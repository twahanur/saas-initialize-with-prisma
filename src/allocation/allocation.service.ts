import { PrismaClient, Prisma } from "../../node_modules/@prisma/client/tenant";

export class AllocationService {
  // Admin: create a new dataset (batch) for a leader and assign customers
  async createLeaderBatch(
    prisma: PrismaClient,
    adminId: number,
    leaderId: number,
    customerIds: number[],
    organizationId: number,
    dateRange?: { startDate?: Date; endDate?: Date },
  ) {
    if (!customerIds?.length) throw new Error("customerIds is required");

    return await prisma.$transaction(async (tx: any) => {
      // Check if there's already an in-progress batch for this leader
      const _Batch = await tx.leaderBatch.findFirst({
        where: {
          leaderId,
          organizationId,
          status: "IN_PROGRESS",
        },
        select: { id: true },
      });
      if (_Batch) {
        throw new Error(
          "There is already an in-progress batch for this leader. Please wait for acceptance or cancel it.",
        );
      }

      // Check if any customer is already assigned to another active or in-progress batch
      const alreadyAssigned = await tx.leaderCustomerAssignment.findMany({
        where: {
          organizationId,
          customerId: { in: customerIds },
          batch: { status: { in: ["ACTIVE", "IN_PROGRESS"] } },
        },
        select: { customerId: true, batchId: true },
      });
      if (alreadyAssigned.length > 0) {
        const ids = alreadyAssigned
          .map((a: { customerId: number; batchId: number }) => a.customerId)
          .join(", ");
        throw new Error(
          `Customers already assigned to another active/in-progress team: ${ids}`,
        );
      }

      // Create new batch with _ status
      const batch = await tx.leaderBatch.create({
        data: {
          leaderId,
          organizationId,
          createdBy: adminId,
          startDate: dateRange?.startDate ?? null,
          endDate: dateRange?.endDate ?? null,
          status: "IN_PROGRESS",
          organizationId: 0, // Placeholder
        },
      });

      // Assign customers to leader in this batch
      await tx.leaderCustomerAssignment.createMany({
        data: customerIds.map((customerId) => ({
          batchId: batch.id,
          customerId,
          organizationId,
          status: "DRAFT", // Unassigned in leader pool initially
          organizationId: 0, // Placeholder
        })),
        skipDuplicates: true,
      });

      return batch;
    });
  }

  // Leader: accept in-progress batch (archives previous active batch)
  async acceptBatch(prisma: PrismaClient, leaderId: number, batchId: number) {
    return await prisma.$transaction(async (tx: any) => {
      // Verify the batch exists and is in-progress for this leader
      const batch = await tx.leaderBatch.findFirst({
        where: {
          id: batchId,
          leaderId,
          organizationId,
          status: "IN_PROGRESS",
        },
        select: { id: true },
      });
      if (!batch) {
        throw new Error("In-progress batch not found or already accepted");
      }

      // Archive existing active batches for this leader
      await tx.leaderBatch.updateMany({
        where: {
          leaderId,
          organizationId,
          status: "ACTIVE",
        },
        data: { status: "ARCHIVED" },
      });

      // Update the batch to ACTIVE
      const updatedBatch = await tx.leaderBatch.update({
        where: { id: batchId },
        data: {
          status: "ACTIVE",
          acceptedAt: new Date(),
          acceptedBy: leaderId,
        },
        include: {
          leaderAssignments: {
            select: { customerId: true },
          },
        },
      });

      return {
        message:
          "Batch accepted successfully. Previous batch has been archived.",
        batch: updatedBatch,
      };
    });
  }

  // Leader: reject/cancel in-progress batch
  async rejectBatch(prisma: PrismaClient, leaderId: number, batchId: number) {
    return await prisma.$transaction(async (tx: any) => {
      // Verify the batch exists and is in-progress for this leader
      const batch = await tx.leaderBatch.findFirst({
        where: { id: batchId, leaderId, status: "IN_PROGRESS" },
        select: { id: true },
      });
      if (!batch) {
        throw new Error("In-progress batch not found or already processed");
      }

      // Delete the batch and its assignments
      await tx.leaderCustomerAssignment.deleteMany({
        where: { batchId },
      });

      await tx.leaderBatch.delete({
        where: { id: batchId },
      });

      return {
        message: "Batch rejected successfully",
      };
    });
  }

  // Leader: get in-progress batches
  async getInProgressBatches(prisma: PrismaClient, leaderId: number) {
    const batches = await prisma.leaderBatch.findMany({
      where: { leaderId, status: "IN_PROGRESS" },
      include: {
        creator: {
          select: {
            id: true,
            userId: true,
            name: true,
            email: true,
          },
        },
        leaderAssignments: {
          select: { customerId: true },
        },
        _count: {
          select: { leaderAssignments: true },
        },
      },
      orderBy: { created_at: "desc" },
    });

    return batches.map((batch: any) => ({
      id: batch.id,
      startDate: batch.startDate,
      endDate: batch.endDate,
      created_at: batch.created_at,
      creator: batch.creator,
      customerCount: batch._count.leaderAssignments,
      status: batch.status,
    }));
  }

  // Leader: distribute customers from active batch to an agent
  async distributeToAgent(
    prisma: PrismaClient,
    leaderId: number,
    agentId: number,
    customerIds: number[],
    organizationId: number,
  ) {
    if (!customerIds?.length) throw new Error("customerIds is required");

    return await prisma.$transaction(async (tx: any) => {
      // Check if agent is in leader's team
      const teamMember = await tx.teamMember.findFirst({
        where: {
          agentId,
          organizationId,
        },
      });

      if (!teamMember) {
        throw new Error(
          "Agent is not assigned to any team. Please contact admin to assign the agent to a team.",
        );
      }

      if (teamMember.leaderId !== leaderId) {
        throw new Error(
          "Agent is not in your team. You can only distribute customers to agents in your team.",
        );
      }

      // Get active batch
      const batch = await tx.leaderBatch.findFirst({
        where: {
          leaderId,
          organizationId,
          status: "ACTIVE",
        },
        select: { id: true },
      });
      if (!batch) throw new Error("No active dataset found for leader");

      // Verify customers belong to the leader's batch
      const count = await tx.leaderCustomerAssignment.count({
        where: {
          batchId: batch.id,
          organizationId,
          customerId: { in: customerIds },
        },
      });
      if (count !== customerIds.length)
        throw new Error("Some customers are not in leader's active dataset");

      // Check if any customer is already assigned to an agent in this batch
      const alreadyAssigned = await tx.agentCustomerAssignment.findMany({
        where: {
          batchId: batch.id,
          organizationId,
          customerId: { in: customerIds },
        },
        select: { customerId: true, agentId: true },
      });
      if (alreadyAssigned.length > 0) {
        const ids = alreadyAssigned
          .map((a: { customerId: number; agentId: number }) => a.customerId)
          .join(", ");
        throw new Error(
          `Customers already assigned to an agent in this team: ${ids}`,
        );
      }

      // Create agent assignments as PENDING (DRAFT) until agent accepts
      await tx.agentCustomerAssignment.createMany({
        data: customerIds.map((customerId) => ({
          batchId: batch.id,
          customerId,
          agentId,
          organizationId,
          status: "DRAFT",
          organizationId: 0, // Placeholder
        })),
        skipDuplicates: true,
      });

      // Update customer type to ASSIGNED
      await tx.customer.updateMany({
        where: {
          id: { in: customerIds },
          organizationId,
        },
        data: { customerType: "ASSIGNED" },
      });

      return { batchId: batch.id, assigned: customerIds.length };
    });
  }

  // Agent: accept ALL pending assignments (DRAFT -> ASSIGNED) for the active batch
  // Similar to leader accepting batch from admin - agent accepts entire pending batch from leader
  // When accepting new batch, previous ASSIGNED customers are removed (agent loses access to old customers)
  async acceptAgentBatch(prisma: PrismaClient, agentId: number) {
    return await prisma.$transaction(async (tx: any) => {
      // Ensure agent belongs to a team and get their leader
      const teamMember = await tx.teamMember.findFirst({
        where: {
          agentId,
          organizationId,
        },
        select: { leaderId: true },
      });
      if (!teamMember) {
        throw new Error("Agent is not assigned to any team");
      }

      // Get ACTIVE batch for team
      const activeBatch = await tx.leaderBatch.findFirst({
        where: {
          leaderId: teamMember.leaderId,
          organizationId,
          status: "ACTIVE",
        },
        select: { id: true },
      });
      if (!activeBatch)
        throw new Error("No active dataset found for your team");

      // Get all pending assignments for this agent in the active batch
      const pendingAssignments = await tx.agentCustomerAssignment.findMany({
        where: {
          batchId: activeBatch.id,
          agentId,
          organizationId,
          status: "DRAFT",
        },
        select: { customerId: true },
      });

      if (pendingAssignments.length === 0) {
        throw new Error("No pending assignments found to accept");
      }

      const newCustomerIds = pendingAssignments.map((a: any) => a.customerId);

      // IMPORTANT: Remove previous ASSIGNED customers (agent loses access to old batch)
      // This mirrors leader behavior: accepting new batch archives previous one
      const previousAssignments = await tx.agentCustomerAssignment.findMany({
        where: {
          batchId: activeBatch.id,
          agentId,
          organizationId,
          status: "ASSIGNED",
        },
        select: { customerId: true },
      });

      const removedCount = previousAssignments.length;

      if (removedCount > 0) {
        const previousCustomerIds = previousAssignments.map(
          (a: any) => a.customerId,
        );

        // Delete previous ASSIGNED assignments
        await tx.agentCustomerAssignment.deleteMany({
          where: {
            batchId: activeBatch.id,
            agentId,
            organizationId,
            status: "ASSIGNED",
          },
        });

        // Mark those customers as DRAFT in leader pool (unassigned, available for redistribution)
        await tx.leaderCustomerAssignment.updateMany({
          where: {
            batchId: activeBatch.id,
            organizationId,
            customerId: { in: previousCustomerIds },
          },
          data: { status: "DRAFT" },
        });
      }

      // Accept new pending assignments: DRAFT -> ASSIGNED
      await tx.agentCustomerAssignment.updateMany({
        where: {
          batchId: activeBatch.id,
          agentId,
          organizationId,
          status: "DRAFT",
        },
        data: { status: "ASSIGNED", assignedAt: new Date() },
      });

      // Reflect acceptance on leader side: mark new customers as ASSIGNED
      await tx.leaderCustomerAssignment.updateMany({
        where: {
          batchId: activeBatch.id,
          organizationId,
          customerId: { in: newCustomerIds },
        },
        data: { status: "ASSIGNED" },
      });

      return {
        message:
          removedCount > 0
            ? `Previous ${removedCount} customer(s) removed. New ${pendingAssignments.length} customer(s) accepted.`
            : "All pending assignments accepted successfully",
        batchId: activeBatch.id,
        accepted: pendingAssignments.length,
        previousCustomersRemoved: removedCount,
      };
    });
  }

  // Agent: reject ALL pending assignments -> remove ACA and return to leader pool (LCA.DRAFT)
  // Similar to leader rejecting batch - agent rejects entire pending batch
  async rejectAgentBatch(prisma: PrismaClient, agentId: number) {
    return await prisma.$transaction(async (tx: any) => {
      // Ensure agent belongs to a team and get their leader
      const teamMember = await tx.teamMember.findUnique({
        where: { agentId },
        select: { leaderId: true },
      });
      if (!teamMember) {
        throw new Error("Agent is not assigned to any team");
      }

      // Get ACTIVE batch for team
      const activeBatch = await tx.leaderBatch.findFirst({
        where: { leaderId: teamMember.leaderId, status: "ACTIVE" },
        select: { id: true },
      });
      if (!activeBatch)
        throw new Error("No active dataset found for your team");

      // Get all pending assignments for this agent
      const pendingAssignments = await tx.agentCustomerAssignment.findMany({
        where: {
          batchId: activeBatch.id,
          agentId,
          status: "DRAFT",
        },
        select: { customerId: true },
      });

      if (pendingAssignments.length === 0) {
        throw new Error("No pending assignments found to reject");
      }

      const customerIds = pendingAssignments.map((a: any) => a.customerId);

      // Delete all pending ACA
      const deleteResult = await tx.agentCustomerAssignment.deleteMany({
        where: {
          batchId: activeBatch.id,
          agentId,
          status: "DRAFT",
        },
      });

      // Mark back to leader pool as DRAFT (unassigned)
      await tx.leaderCustomerAssignment.updateMany({
        where: { batchId: activeBatch.id, customerId: { in: customerIds } },
        data: { status: "DRAFT" },
      });

      return {
        message: "All pending assignments rejected and returned to leader pool",
        batchId: activeBatch.id,
        rejected: deleteResult.count || 0,
      };
    });
  }

  // Leader: auto-distribute customers evenly to all agents in team
  async autoDistributeToTeam(prisma: PrismaClient, leaderId: number) {
    return await prisma.$transaction(async (tx: any) => {
      // Get active batch
      const batch = await tx.leaderBatch.findFirst({
        where: { leaderId, status: "ACTIVE" },
        select: { id: true },
      });
      if (!batch) throw new Error("No active dataset found for leader");

      // Get all team members (agents) for this leader
      const teamMembers = await tx.teamMember.findMany({
        where: { leaderId },
        select: {
          agentId: true,
          agent: {
            select: {
              id: true,
              name: true,
              is_active: true,
            },
          },
        },
      });

      if (teamMembers.length === 0) {
        throw new Error(
          "No agents assigned to your team. Please contact admin to assign agents.",
        );
      }

      // Filter only active agents
      const activeAgents = teamMembers.filter((tm: any) => tm.agent.is_active);
      if (activeAgents.length === 0) {
        throw new Error(
          "No active agents in your team. All agents are inactive.",
        );
      }

      // Get unassigned customers from leader's batch
      const leaderCustomers = await tx.leaderCustomerAssignment.findMany({
        where: { batchId: batch.id },
        select: { customerId: true },
      });

      const alreadyAssignedToAgents = await tx.agentCustomerAssignment.findMany(
        {
          where: { batchId: batch.id },
          select: { customerId: true },
        },
      );

      const assignedCustomerIds = new Set(
        alreadyAssignedToAgents.map((a: any) => a.customerId),
      );
      const unassignedCustomers = leaderCustomers
        .filter((lc: any) => !assignedCustomerIds.has(lc.customerId))
        .map((lc: any) => lc.customerId);

      if (unassignedCustomers.length === 0) {
        return {
          message: "All customers are already assigned to agents",
          distributed: [],
          totalDistributed: 0,
        };
      }

      // Distribute customers evenly using round-robin
      const agentIds = activeAgents.map((tm: any) => tm.agentId);
      const assignments: Array<{
        batchId: number;
        customerId: number;
        agentId: number;
      }> = [];
      const distribution: Record<number, number> = {};

      unassignedCustomers.forEach((customerId: number, index: number) => {
        const agentIndex = index % agentIds.length;
        const agentId = agentIds[agentIndex];

        assignments.push({
          batchId: batch.id,
          customerId,
          agentId,
        });

        distribution[agentId] = (distribution[agentId] || 0) + 1;
      });

      // Create all assignments as PENDING (DRAFT) until agents accept
      await tx.agentCustomerAssignment.createMany({
        data: assignments.map((a) => ({ ...a, status: "DRAFT", organizationId: 0 })),
        skipDuplicates: true,
      });

      // Update customer type to ASSIGNED for all distributed customers
      await tx.customer.updateMany({
        where: { id: { in: unassignedCustomers } },
        data: { customerType: "ASSIGNED" },
      });

      // Build response with agent names (no DB query needed)
      const distributionDetails = Object.entries(distribution).map(
        ([agentId, count]) => {
          const agent = activeAgents.find(
            (tm: any) => tm.agentId === Number(agentId),
          );
          return {
            agentId: Number(agentId),
            agentName: agent?.agent?.name || "Unknown",
            customersAssigned: count,
          };
        },
      );

      return {
        message: "Customers auto-distributed successfully",
        batchId: batch.id,
        totalDistributed: unassignedCustomers.length,
        agentCount: agentIds.length,
        distributed: distributionDetails,
      };
    });
  }

  // Leader: get their assigned customers
  async getLeaderAssignedCustomers(prisma: PrismaClient, leaderId: number) {
    const batch = await prisma.leaderBatch.findFirst({
      where: { leaderId, status: "ACTIVE" },
      select: { id: true },
    });
    if (!batch) {
      return { leaderId, customers: [] };
    }

    const assignments = await prisma.leaderCustomerAssignment.findMany(
      {
        where: { batchId: batch.id },
        include: {
          customer: {
            select: {
              id: true,
              customerId: true,
              name: true,
              phone: true,
              email: true,
              customerType: true,
              // addresses and customFields removed for performance
            },
          },
        },
        orderBy: { assignedAt: "desc" },
      },
    );

    return {
      leaderId,
      batchId: batch.id,
      customers: assignments.map((a: any) => ({
        ...a.customer,
        status: a.status,
        cancelCount: a.cancelCount,
        assignedAt: a.assignedAt,
        lastContactAt: a.lastContactAt,
      })),
    };
  }

  // Leader: get customers NOT yet assigned to any agent (waiting for agent assignment)
  async getLeaderUnassignedCustomers(prisma: PrismaClient, leaderId: number) {
    const batch = await prisma.leaderBatch.findFirst({
      where: { leaderId, status: "ACTIVE" },
      select: { id: true },
    });
    if (!batch) {
      return { leaderId, batchId: null, customers: [] };
    }

    // Get all customers in leader's batch
    const leaderCustomers = await prisma.leaderCustomerAssignment.findMany({
      where: { batchId: batch.id },
      select: { customerId: true },
    });

    // Get customers already assigned to agents (both DRAFT and ASSIGNED)
    const agentAssignments = await prisma.agentCustomerAssignment.findMany({
      where: { batchId: batch.id },
      select: { customerId: true },
    });

    // Filter out customers that have agent assignments
    const assignedCustomerIds = new Set(
      agentAssignments.map((a: any) => a.customerId),
    );
    const unassignedCustomerIds = leaderCustomers
      .filter((lc: any) => !assignedCustomerIds.has(lc.customerId))
      .map((lc: any) => lc.customerId);

    if (unassignedCustomerIds.length === 0) {
      return {
        leaderId,
        batchId: batch.id,
        totalUnassigned: 0,
        customers: [],
      };
    }

    // Fetch full customer details for unassigned customers
    const customers = await prisma.customer.findMany({
      where: { id: { in: unassignedCustomerIds } },
      select: {
        id: true,
        customerId: true,
        name: true,
        phone: true,
        email: true,
        customerType: true,
        addresses: true,
        customFields: true,
      },
      orderBy: { created_at: "desc" },
    });

    return {
      leaderId,
      batchId: batch.id,
      totalCustomers: leaderCustomers.length,
      customers,
    };
  }

  // Agent: get their assigned customers (only ASSIGNED status - after batch acceptance)
  async getAgentAssignedCustomers(prisma: PrismaClient, agentId: number, batchId?: number) {
    const where: any = { agentId, status: "ASSIGNED" }; // Only show accepted customers

    // If batchId is provided, filter by it; otherwise get from all batches
    if (batchId) {
      where.batchId = batchId;
    } else {
      // Get only active batches
      where.batch = { status: "ACTIVE" };
    }

    const assignments = await prisma.agentCustomerAssignment.findMany({
      where,
      include: {
        customer: {
          select: {
            id: true,
            customerId: true,
            name: true,
            phone: true,
            email: true,
            customerType: true,
            // Removed for performance: addresses, customFields, detailed personal info
            // Orders summary without nested product details
            orders: {
              select: {
                id: true,
                orderDate: true,
                quantity: true,
                totalAmount: true,
                commission: true,
              },
              orderBy: { orderDate: "desc" },
              take: 10, // Limit to recent 10 orders for performance
            },
          },
        },
        batch: {
          select: {
            id: true,
            leaderId: true,
            status: true,
          },
        },
      },
      orderBy: { assignedAt: "desc" },
    });

    return {
      agentId,
      customers: assignments.map((a: any) => ({
        ...a.customer,
        batchId: a.batchId,
        status: a.status,
        assignedAt: a.assignedAt,
        lastContactAt: a.lastContactAt,
        batch: a.batch,
      })),
    };
  }

  // Agent: view pending (DRAFT) assignments awaiting approval
  async getAgentPendingAssignments(prisma: PrismaClient, agentId: number, batchId?: number) {
    // If batchId not provided, scope to the team's ACTIVE batch if any
    let targetBatchId = batchId;

    if (!targetBatchId) {
      // Try to infer via team membership
      const teamMember = await prisma.teamMember.findUnique({
        where: { agentId },
        select: { leaderId: true },
      });

      if (teamMember) {
        const activeBatch = await prisma.leaderBatch.findFirst({
          where: { leaderId: teamMember.leaderId, status: "ACTIVE" },
          select: { id: true },
        });
        targetBatchId = activeBatch?.id;
      }
    }

    const where: any = { agentId, status: "DRAFT" };
    if (targetBatchId) {
      where.batchId = targetBatchId;
    } else {
      // Fallback: only from ACTIVE batches if batchId unknown
      where.batch = { status: "ACTIVE" };
    }

    const assignments = await prisma.agentCustomerAssignment.findMany({
      where,
      include: {
        customer: {
          select: {
            id: true,
            customerId: true,
            name: true,
            customerType: true,
          },
        },
        batch: {
          select: {
            id: true,
            leaderId: true,
            status: true,
            startDate: true,
            endDate: true,
          },
        },
      },
      orderBy: { assignedAt: "desc" },
    });

    // If a specific batch was requested, surface it; else derive from first result if present
    const batchInfo =
      assignments[0]?.batch || (targetBatchId ? { id: targetBatchId } : null);

    return {
      agentId,
      batch: batchInfo,
      pendingCount: assignments.length,
      customers: assignments.map((a: any) => ({
        ...a.customer,
        batchId: a.batchId,
        status: a.status,
        assignedAt: a.assignedAt,
      })),
    };
  }

  // Reports for leader (self) or admin (by leader)
  async getLeaderReport(prisma: PrismaClient, leaderId: number) {
    // Active batch only
    const batch = await prisma.leaderBatch.findFirst({
      where: { leaderId, status: "ACTIVE" },
      select: { id: true },
    });
    if (!batch) {
      return {
        leaderId,
        batch: null,
        totals: { totalAssigned: 0, ordered: 0, cancelled: 0, draft: 0 },
      };
    }

    const [totalAssigned, draft, orderedCustomers, cancelledCustomers] =
      await Promise.all([
        prisma.leaderCustomerAssignment.count({
          where: { batchId: batch.id },
        }),
        prisma.leaderCustomerAssignment.count({
          where: { batchId: batch.id, status: "DRAFT" },
        }),
        // Distinct customers with orders in this batch
        prisma.order.findMany({
          where: { batchId: batch.id },
          select: { customerId: true },
          distinct: ["customerId"],
        }),
        // Distinct customers with at least one CANCELLED contact in this batch
        prisma.contactLog.findMany({
          where: { batchId: batch.id, outcome: "CANCELLED" },
          select: { customerId: true },
          distinct: ["customerId"],
        }),
      ]);

    return {
      leaderId,
      batch: { id: batch.id },
      totals: {
        totalAssigned,
        ordered: orderedCustomers.length,
        cancelled: cancelledCustomers.length,
        draft,
      },
    };
  }

  // ==================== TEAM MANAGEMENT ====================

  // Admin: Assign an agent to a team leader
  async assignAgentToTeam(prisma: PrismaClient, adminId: number, leaderId: number, agentId: number) {
    // Check if agent already belongs to a team
    const existingMembership = await prisma.teamMember.findUnique({
      where: { agentId },
      include: {
        leader: {
          select: { id: true, userId: true, name: true, email: true },
        },
      },
    });

    if (existingMembership) {
      throw new Error(
        `Agent is already assigned to team leader: ${existingMembership.leader.name} (${existingMembership.leader.email}). Please remove them first.`,
      );
    }

    // Create team membership
    const teamMember = await prisma.teamMember.create({
      data: {
        leaderId,
        agentId,
        organizationId,
        assignedBy: adminId,
        organizationId: 0, // Placeholder
      },
      include: {
        leader: {
          select: { id: true, userId: true, name: true, email: true },
        },
        agent: {
          select: { id: true, userId: true, name: true, email: true },
        },
      },
    });

    return {
      message: "Agent successfully assigned to team",
      teamMember,
    };
  }

  // Admin: Assign multiple agents to a team leader at once
  async assignAgentsToTeam(
    prisma: PrismaClient,
    adminId: number,
    leaderId: number,
    agentIds: number[],
    organizationId: number,
  ) {
    if (!agentIds?.length) {
      throw new Error("At least one agentId is required");
    }

    // Check which agents are already assigned to a team
    const existingMemberships = await prisma.teamMember.findMany({
      where: { agentId: { in: agentIds } },
      include: {
        leader: {
          select: { id: true, userId: true, name: true, email: true },
        },
        agent: {
          select: { id: true, userId: true, name: true, email: true },
        },
      },
    });

    const alreadyAssignedAgentIds = existingMemberships.map(
      (m: any) => m.agentId,
    );
    const newAgentIds = agentIds.filter(
      (id) => !alreadyAssignedAgentIds.includes(id),
    );

    if (newAgentIds.length === 0) {
      const details = existingMemberships.map(
        (m: any) =>
          `${m.agent.name} (${m.agent.email}) -> ${m.leader.name} (${m.leader.email})`,
      );
      throw new Error(
        `All agents are already assigned to teams: ${details.join(", ")}`,
      );
    }

    // Create team memberships for new agents
    // Note: createManyAndReturn might not be available in all Prisma versions, 
    // but we'll use it as it was in the original code.
    const createdMembers = await (prisma.teamMember as any).createManyAndReturn(
      {
        data: newAgentIds.map((agentId) => ({
          leaderId,
          agentId,
          organizationId,
          assignedBy: adminId,
          organizationId: 0, // Placeholder
        })),
        skipDuplicates: true,
      },
    );

    // Fetch the created members with relations
    const teamMembers = await prisma.teamMember.findMany({
      where: { agentId: { in: newAgentIds } },
      include: {
        leader: {
          select: { id: true, userId: true, name: true, email: true },
        },
        agent: {
          select: { id: true, userId: true, name: true, email: true },
        },
      },
    });

    const skippedAgents = existingMemberships.map((m: any) => ({
      agentId: m.agentId,
      agentName: m.agent.name,
      agentEmail: m.agent.email,
      existingLeader: m.leader.name,
      existingLeaderEmail: m.leader.email,
    }));

    return {
      message:
        skippedAgents.length > 0
          ? `${newAgentIds.length} agent(s) assigned successfully. ${skippedAgents.length} agent(s) skipped (already assigned to a team).`
          : `${newAgentIds.length} agent(s) successfully assigned to team`,
      assigned: teamMembers,
      skipped: skippedAgents,
      totalAssigned: newAgentIds.length,
      totalSkipped: skippedAgents.length,
    };
  }

  // Admin: Remove an agent from their team
  async removeAgentFromTeam(prisma: PrismaClient, agentId: number) {
    const teamMember = await prisma.teamMember.findUnique({
      where: { agentId },
    });

    if (!teamMember) {
      throw new Error("Agent is not assigned to any team");
    }

    await prisma.teamMember.delete({
      where: { agentId },
    });

    return {
      message: "Agent successfully removed from team",
    };
  }

  // Leader or Admin: Get team members for a leader
  async getTeamMembers(prisma: PrismaClient, leaderId: number) {
    // Get active batch for this leader
    const activeBatch = await prisma.leaderBatch.findFirst({
      where: { leaderId, status: "ACTIVE" },
      select: { id: true },
    });

    const teamMembers = await prisma.teamMember.findMany({
      where: { leaderId },
      select: {
        id: true,
        agentId: true,
        assignedAt: true,
        agent: {
          select: {
            id: true,
            userId: true,
            name: true,
            email: true,
            phone: true,
            is_active: true,
          },
        },
        assigner: {
          select: {
            id: true,
            userId: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: { assignedAt: "desc" },
    });

    // Get assigned customer details for each agent in the active batch
    const membersWithCustomers = await Promise.all(
      teamMembers.map(async (tm: any) => {
        let assignedCustomers: any[] = [];
        let pendingCustomers: any[] = [];

        if (activeBatch) {
          // Get ASSIGNED customers (accepted batch)
          const assigned = await prisma.agentCustomerAssignment.findMany({
            where: {
              batchId: activeBatch.id,
              agentId: tm.agentId,
              status: "ASSIGNED",
            },
            include: {
              customer: {
                select: {
                  id: true,
                  customerId: true,
                  name: true,
                  phone: true,
                  email: true,
                  customerType: true,
                  addresses: true,
                  customFields: true,
                },
              },
            },
            orderBy: { assignedAt: "desc" },
          });

          assignedCustomers = assigned.map((a: any) => ({
            ...a.customer,
            assignedAt: a.assignedAt,
            lastContactAt: a.lastContactAt,
          }));

          // Get DRAFT customers (pending acceptance)
          const pending = await prisma.agentCustomerAssignment.findMany({
            where: {
              batchId: activeBatch.id,
              agentId: tm.agentId,
              status: "DRAFT",
            },
            include: {
              customer: {
                select: {
                  id: true,
                  customerId: true,
                  name: true,
                  phone: true,
                  email: true,
                  customerType: true,
                  addresses: true,
                  customFields: true,
                },
              },
            },
            orderBy: { assignedAt: "desc" },
          });

          pendingCustomers = pending.map((p: any) => ({
            ...p.customer,
            assignedAt: p.assignedAt,
          }));
        }

        return {
          id: tm.id,
          agent: tm.agent,
          assignedAt: tm.assignedAt,
          assignedBy: tm.assigner,
          currentBatch: null,
        })),
      };
    }

    // ✅ OPTIMIZED: Batch fetch ALL assignments at once (not per agent)
    const agentIds = teamMembers.map((tm: any) => tm.agentId);
    
    const [allAssignments, allPending] = await Promise.all([
      // Get ALL ASSIGNED customers for ALL agents in ONE query
      (prisma as any).agentCustomerAssignment.findMany({
        where: {
          batchId: activeBatch.id,
          agentId: { in: agentIds },
          status: "ASSIGNED",
        },
        select: {
          agentId: true,
          assignedAt: true,
          lastContactAt: true,
          customer: {
            select: {
              id: true,
              customerId: true,
              name: true,
              phone: true,
              email: true,
              customerType: true,
              // ❌ Don't load heavy fields
              // addresses: true,
              // customFields: true,
            },
          },
        },
        orderBy: { assignedAt: "desc" },
      }),
      // Get ALL DRAFT customers for ALL agents in ONE query
      (prisma as any).agentCustomerAssignment.findMany({
        where: {
          batchId: activeBatch.id,
          agentId: { in: agentIds },
          status: "DRAFT",
        },
        select: {
          agentId: true,
          assignedAt: true,
          customer: {
            select: {
              id: true,
              customerId: true,
              name: true,
              phone: true,
              email: true,
              customerType: true,
            },
          },
        },
        orderBy: { assignedAt: "desc" },
      }),
    ]);

    // ✅ Group assignments by agentId in memory (fast)
    const assignmentsByAgent: Record<number, any[]> = {};
    const pendingByAgent: Record<number, any[]> = {};

    allAssignments.forEach((a: any) => {
      if (!assignmentsByAgent[a.agentId]) {
        assignmentsByAgent[a.agentId] = [];
      }
      assignmentsByAgent[a.agentId].push({
        ...a.customer,
        assignedAt: a.assignedAt,
        lastContactAt: a.lastContactAt,
      });
    });

    allPending.forEach((p: any) => {
      if (!pendingByAgent[p.agentId]) {
        pendingByAgent[p.agentId] = [];
      }
      pendingByAgent[p.agentId].push({
        ...p.customer,
        assignedAt: p.assignedAt,
      });
    });

    // ✅ Map data to team members (in memory, no more DB queries)
    const membersWithCustomers = teamMembers.map((tm: any) => {
      const assignedCustomers = assignmentsByAgent[tm.agentId] || [];
      const pendingCustomers = pendingByAgent[tm.agentId] || [];

      return {
        id: tm.id,
        agent: tm.agent,
        assignedAt: tm.assignedAt,
        assignedBy: tm.assigner,
        currentBatch: {
          batchId: activeBatch.id,
          assignedCount: assignedCustomers.length,
          pendingCount: pendingCustomers.length,
          totalCustomers: assignedCustomers.length + pendingCustomers.length,
          // Only include customer lists if needed (< 50 customers per agent)
          assignedCustomers: assignedCustomers.length < 50 ? assignedCustomers : [],
          pendingCustomers: pendingCustomers.length < 50 ? pendingCustomers : [],
        },
      };
    });

    return {
      leaderId,
      teamSize: teamMembers.length,
      activeBatchId: activeBatch.id,
      members: membersWithCustomers,
    };
  }

  // Admin: Get all teams with their members
  async getAllTeams(prisma: PrismaClient) {
    const teams = await prisma.user.findMany({
      where: {
        roles: {
          some: {
            role: {
              name: "TEAM_LEADER",
            },
          },
        },
      },
      select: {
        id: true,
        userId: true,
        name: true,
        email: true,
        teamsLed: {
          include: {
            agent: {
              select: {
                id: true,
                userId: true,
                name: true,
                email: true,
                is_active: true,
              },
            },
          },
        },
      },
    });

    return teams.map((leader: any) => ({
      leader: {
        id: leader.id,
        userId: leader.userId,
        name: leader.name,
        email: leader.email,
      },
      teamSize: leader.teamsLed.length,
      members: leader.teamsLed.map((tm: any) => tm.agent),
    }));
  }

  // Admin: assign or update team daily target
  async assignTeamTarget(
    prisma: PrismaClient,
    organizationId: number,
    adminId: number,
    leaderId: number,
    targetDate: Date,
    totalTarget: number,
  ) {
    // normalize date to midnight UTC (store date-only)
    const dateOnly = new Date(targetDate);
    dateOnly.setHours(0, 0, 0, 0);

    const existing = await prisma.teamTarget.findFirst({
      where: { organizationId, leaderId, targetDate: dateOnly },
    });

    if (existing) {
      const updated = await prisma.teamTarget.update({
        where: { id: existing.id },
        data: { totalTarget: new Prisma.Decimal(totalTarget) as any },
      });
      return updated;
    }

    const created = await prisma.teamTarget.create({
      data: {
        organizationId,
        leaderId,
        targetDate: dateOnly,
        totalTarget: new Prisma.Decimal(totalTarget) as any,
        createdBy: adminId,
      },
    });

    return created;
  }

  // removed: moved team hourly target report to report.service

  // Get customers who have been contacted but not converted (for reassignment)
  // Returns customers with contact logs but NO order placed, or cancelled/no-order outcomes
  async getContactedNotConvertedCustomers(
    prisma: PrismaClient,
    leaderId: number,
    filters?: {
      agentId?: number;
      excludeAssigned?: boolean; // exclude currently assigned customers
      limit?: number;
    },
  ) {
    const batch = await prisma.leaderBatch.findFirst({
      where: { leaderId, status: "ACTIVE" },
      select: { id: true },
    });

    if (!batch) {
      return {
        leaderId,
        batchId: null,
        customers: [],
      };
    }

    // Find all customers with contact logs (CONTACTED, NO_ORDER, or CANCELLED) but never ORDER_PLACED
    const contactedCustomers = await prisma.contactLog.findMany({
      where: {
        batchId: batch.id,
        outcome: { in: ["CONTACTED", "NO_ORDER", "CANCELLED"] },
        ...(filters?.agentId && { actorId: filters.agentId }),
      },
      select: { customerId: true },
      distinct: ["customerId"],
    });

    const contactedCustomerIds = contactedCustomers.map((c) => c.customerId);

    if (contactedCustomerIds.length === 0) {
      return {
        leaderId,
        batchId: batch.id,
        totalContacted: 0,
        customers: [],
      };
    }

    // Exclude customers who have ORDER_PLACED outcome
    const orderedCustomers = await prisma.contactLog.findMany({
      where: {
        batchId: batch.id,
        customerId: { in: contactedCustomerIds },
        outcome: "ORDER_PLACED",
      },
      select: { customerId: true },
      distinct: ["customerId"],
    });

    const orderedCustomerIds = new Set(
      orderedCustomers.map((c) => c.customerId),
    );
    const notConvertedIds = contactedCustomerIds.filter(
      (id) => !orderedCustomerIds.has(id),
    );

    if (notConvertedIds.length === 0) {
      return {
        leaderId,
        batchId: batch.id,
        totalContacted: contactedCustomerIds.length,
        totalNotConverted: 0,
        customers: [],
      };
    }

    // Optionally exclude customers currently assigned to an agent
    let finalCustomerIds = notConvertedIds;
    if (filters?.excludeAssigned) {
      const currentlyAssigned = await prisma.agentCustomerAssignment.findMany({
        where: {
          batchId: batch.id,
          customerId: { in: notConvertedIds },
          status: "ASSIGNED",
        },
        select: { customerId: true },
      });
      const assignedIds = new Set(currentlyAssigned.map((a) => a.customerId));
      finalCustomerIds = notConvertedIds.filter((id) => !assignedIds.has(id));
    }

    // Apply limit if provided
    const limitedIds = filters?.limit
      ? finalCustomerIds.slice(0, filters.limit)
      : finalCustomerIds;

    // Fetch full customer details
    const customers = await prisma.customer.findMany({
      where: { id: { in: limitedIds } },
      select: {
        id: true,
        customerId: true,
        name: true,
        phone: true,
        email: true,
        customerType: true,
        addresses: true,
        contactLogs: {
          where: { batchId: batch.id },
          orderBy: { created_at: "desc" },
          take: 5,
          select: {
            id: true,
            outcome: true,
            note: true,
            created_at: true,
            actor: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
      orderBy: { updated_at: "desc" },
    });

    return {
      leaderId,
      batchId: batch.id,
      totalContacted: contactedCustomerIds.length,
      totalNotConverted: notConvertedIds.length,
      totalReturned: customers.length,
      customers,
    };
  }
}

export default new AllocationService();