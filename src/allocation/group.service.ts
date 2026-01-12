import { PrismaClient } from "../../node_modules/@prisma/client/tenant";

export class GroupService {
  // ==================== GROUP MANAGEMENT ====================

  /**
   * Create a new group under a team leader
   */
  async createGroup(
    prisma: PrismaClient,
    leaderId: number,
    name: string,
    description: string | undefined,
    organizationId: number,
  ) {
    // Check if group name already exists for this leader
    const existing = await prisma.leaderGroup.findUnique({
      where: {
        leaderId,
        name,
        organizationId,
      },
    });

    if (existing) {
      throw new Error(`Group "${name}" already exists`);
    }

    const group = await prisma.leaderGroup.create({
      data: {
        name,
        description,
        leaderId,
        organizationId: 0, // Placeholder
      },
      include: {
        leader: {
          select: { id: true, userId: true, name: true, email: true },
        },
      },
    });

    return {
      message: "Group created successfully",
      group,
    };
  }

  /**
   * Get all groups for a team leader
   */
  async getGroups(prisma: PrismaClient, leaderId: number) {
    const groups = await prisma.leaderGroup.findMany({
      where: { leaderId, isActive: true },
      include: {
        groupLeader: {
          select: { id: true, userId: true, name: true, email: true },
        },
        members: {
          include: {
            agent: {
              select: { id: true, userId: true, name: true, email: true, is_active: true },
            },
          },
        },
        _count: {
          select: { customerAssignments: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return groups.map((group: any) => ({
      id: group.id,
      name: group.name,
      description: group.description,
      groupLeader: group.groupLeader,
      memberCount: group.members.length,
      customerCount: group._count.customerAssignments,
      members: group.members.map((m: any) => m.agent),
      createdAt: group.createdAt,
    }));
  }

  /**
   * Get a single group with details
   */
  async getGroup(prisma: PrismaClient, leaderId: number, groupId: number) {
    const group = await prisma.leaderGroup.findFirst({
      where: { id: groupId, leaderId },
      include: {
        leader: {
          select: { id: true, userId: true, name: true, email: true },
        },
        groupLeader: {
          select: { id: true, userId: true, name: true, email: true },
        },
        members: {
          include: {
            agent: {
              select: { id: true, userId: true, name: true, email: true, is_active: true },
            },
          },
        },
        customerAssignments: {
          include: {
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
        },
      },
    });

    if (!group) {
      throw new Error("Group not found");
    }

    return {
      id: group.id,
      name: group.name,
      description: group.description,
      leader: group.leader,
      groupLeader: group.groupLeader,
      members: group.members.map((m: any) => m.agent),
      customers: group.customerAssignments.map((ca: any) => ({
        ...ca.customer,
        assignedAt: ca.assignedAt,
        status: ca.status,
      })),
      createdAt: group.createdAt,
    };
  }

  /**
   * Update group details
   */
  async updateGroup(
    prisma: PrismaClient,
    leaderId: number,
    groupId: number,
    data: { name?: string; description?: string },
  ) {
    const group = await prisma.leaderGroup.findFirst({
      where: { id: groupId, leaderId },
    });

    if (!group) {
      throw new Error("Group not found");
    }

    // Check if new name conflicts with existing group
    if (data.name && data.name !== group.name) {
      const existing = await prisma.leaderGroup.findUnique({
        where: {
          leaderId_name: { leaderId, name: data.name },
        },
      });
      if (existing) {
        throw new Error(`Group "${data.name}" already exists`);
      }
    }

    const updated = await prisma.leaderGroup.update({
      where: { id: groupId },
      data,
    });

    return {
      message: "Group updated successfully",
      group: updated,
    };
  }

  /**
   * Delete (deactivate) a group
   */
  async deleteGroup(prisma: PrismaClient, leaderId: number, groupId: number) {
    const group = await prisma.leaderGroup.findFirst({
      where: { id: groupId, leaderId },
    });

    if (!group) {
      throw new Error("Group not found");
    }

    // Soft delete - just deactivate
    await prisma.leaderGroup.update({
      where: { id: groupId },
      data: { isActive: false },
    });

    // Remove agents from the group
    await prisma.teamMember.updateMany({
      where: { groupId },
      data: { groupId: null },
    });

    return {
      message: "Group deleted successfully",
    };
  }

  // ==================== GROUP LEADER MANAGEMENT ====================

  /**
   * Promote an agent to group leader
   */
  async setGroupLeader(prisma: PrismaClient, leaderId: number, groupId: number, agentId: number) {
    const group = await prisma.leaderGroup.findFirst({
      where: { id: groupId, leaderId },
    });

    if (!group) {
      throw new Error("Group not found");
    }

    // Verify agent is in the team
    const teamMember = await prisma.teamMember.findUnique({
      where: { agentId },
      include: {
        agent: {
          select: { id: true, userId: true, name: true, email: true },
        },
      },
    });

    if (!teamMember || teamMember.leaderId !== leaderId) {
      throw new Error("Agent is not in your team");
    }

    // If agent is not in this group, add them
    if (teamMember.groupId !== groupId) {
      await prisma.teamMember.update({
        where: { agentId },
        data: { groupId },
      });
    }

    // Set as group leader
    const updated = await prisma.leaderGroup.update({
      where: { id: groupId },
      data: { groupLeaderId: agentId },
      include: {
        groupLeader: {
          select: { id: true, userId: true, name: true, email: true },
        },
      },
    });

    return {
      message: `${teamMember.agent.name} is now the group leader of "${group.name}"`,
      group: updated,
    };
  }

  /**
   * Remove group leader (demote to regular member)
   */
  async removeGroupLeader(prisma: PrismaClient, leaderId: number, groupId: number) {
    const group = await prisma.leaderGroup.findFirst({
      where: { id: groupId, leaderId },
    });

    if (!group) {
      throw new Error("Group not found");
    }

    await prisma.leaderGroup.update({
      where: { id: groupId },
      data: { groupLeaderId: null },
    });

    return {
      message: "Group leader removed",
    };
  }

  // ==================== GROUP MEMBER MANAGEMENT ====================

  /**
   * Add agents to a group
   */
  async addAgentsToGroup(prisma: PrismaClient, leaderId: number, groupId: number, agentIds: number[]) {
    const group = await prisma.leaderGroup.findFirst({
      where: { id: groupId, leaderId },
    });

    if (!group) {
      throw new Error("Group not found");
    }

    // Verify all agents are in the leader's team
    const teamMembers = await prisma.teamMember.findMany({
      where: {
        agentId: { in: agentIds },
        leaderId,
      },
      include: {
        agent: {
          select: { id: true, name: true },
        },
      },
    });

    if (teamMembers.length !== agentIds.length) {
      const foundIds = teamMembers.map((m: any) => m.agentId);
      const notFound = agentIds.filter((id) => !foundIds.includes(id));
      throw new Error(`Agents not in your team: ${notFound.join(", ")}`);
    }

    // Update agents to be in this group
    await prisma.teamMember.updateMany({
      where: {
        agentId: { in: agentIds },
        leaderId,
      },
      data: { groupId },
    });

    return {
      message: `${agentIds.length} agent(s) added to group "${group.name}"`,
      addedAgents: teamMembers.map((m: any) => m.agent),
    };
  }

  /**
   * Remove agents from a group
   */
  async removeAgentsFromGroup(prisma: PrismaClient, leaderId: number, groupId: number, agentIds: number[]) {
    const group = await prisma.leaderGroup.findFirst({
      where: { id: groupId, leaderId },
    });

    if (!group) {
      throw new Error("Group not found");
    }

    // Check if any of the agents is the group leader
    if (group.groupLeaderId && agentIds.includes(group.groupLeaderId)) {
      throw new Error("Cannot remove group leader from the group. Demote them first.");
    }

    await prisma.teamMember.updateMany({
      where: {
        agentId: { in: agentIds },
        groupId,
      },
      data: { groupId: null },
    });

    return {
      message: `${agentIds.length} agent(s) removed from group`,
    };
  }

  // ==================== GROUP CUSTOMER ASSIGNMENT ====================

  /**
   * Assign customers to a group
   */
  async assignCustomersToGroup(
    prisma: PrismaClient,
    leaderId: number,
    groupId: number,
    customerIds: number[],
  ) {
    if (!customerIds?.length) {
      throw new Error("customerIds is required");
    }

    return await prisma.$transaction(async (tx: any) => {
      // Verify group belongs to leader
      const group = await tx.leaderGroup.findFirst({
        where: { id: groupId, leaderId },
      });

      if (!group) {
        throw new Error("Group not found");
      }

      // Get active batch for leader
      const batch = await tx.leaderBatch.findFirst({
        where: { leaderId, status: "ACTIVE" },
        select: { id: true },
      });

      if (!batch) {
        throw new Error("No active dataset found. Please accept a batch first.");
      }

      // Verify customers are in leader's batch
      const leaderAssignments = await tx.leaderCustomerAssignment.count({
        where: {
          batchId: batch.id,
          customerId: { in: customerIds },
        },
      });

      if (leaderAssignments !== customerIds.length) {
        throw new Error("Some customers are not in your active dataset");
      }

      // Check if any customer is already assigned to a group in this batch
      const alreadyAssigned = await tx.groupCustomerAssignment.findMany({
        where: {
          batchId: batch.id,
          customerId: { in: customerIds },
        },
        include: {
          group: { select: { name: true } },
        },
      });

      if (alreadyAssigned.length > 0) {
        const details = alreadyAssigned.map(
          (a: any) => `${a.customerId} (${a.group.name})`,
        );
        throw new Error(`Customers already assigned to groups: ${details.join(", ")}`);
      }

      // Create group customer assignments
      await tx.groupCustomerAssignment.createMany({
        data: customerIds.map((customerId) => ({
          groupId,
          batchId: batch.id,
          customerId,
          assignedBy: leaderId,
          organizationId: 0, // Placeholder
        })),
        skipDuplicates: true,
      });

      return {
        message: `${customerIds.length} customer(s) assigned to group "${group.name}"`,
        batchId: batch.id,
        groupId,
        assignedCount: customerIds.length,
      };
    });
  }

  /**
   * Remove customers from a group
   */
  async removeCustomersFromGroup(
    prisma: PrismaClient,
    leaderId: number,
    groupId: number,
    customerIds: number[],
  ) {
    const group = await prisma.leaderGroup.findFirst({
      where: { id: groupId, leaderId },
    });

    if (!group) {
      throw new Error("Group not found");
    }

    const deleted = await prisma.groupCustomerAssignment.deleteMany({
      where: {
        groupId,
        customerId: { in: customerIds },
      },
    });

    return {
      message: `${deleted.count} customer(s) removed from group`,
      removedCount: deleted.count,
    };
  }

  /**
   * Get customers assigned to a group
   */
  async getGroupCustomers(prisma: PrismaClient, leaderId: number, groupId: number) {
    const group = await prisma.leaderGroup.findFirst({
      where: { id: groupId, leaderId },
      include: {
        customerAssignments: {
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
              },
            },
          },
          orderBy: { assignedAt: "desc" },
        },
      },
    });

    if (!group) {
      throw new Error("Group not found");
    }

    return {
      groupId,
      groupName: group.name,
      customers: group.customerAssignments.map((ca: any) => ({
        ...ca.customer,
        assignedAt: ca.assignedAt,
        status: ca.status,
      })),
      totalCustomers: group.customerAssignments.length,
    };
  }

  /**
   * Auto-distribute customers evenly to all groups
   */
  async autoDistributeToGroups(prisma: PrismaClient, leaderId: number) {
    return await prisma.$transaction(async (tx: any) => {
      // Get active batch
      const batch = await tx.leaderBatch.findFirst({
        where: { leaderId, status: "ACTIVE" },
        select: { id: true },
      });

      if (!batch) {
        throw new Error("No active dataset found");
      }

      // Get all active groups for this leader
      const groups = await tx.leaderGroup.findMany({
        where: { leaderId, isActive: true },
        select: { id: true, name: true },
      });

      if (groups.length === 0) {
        throw new Error("No groups found. Please create groups first.");
      }

      // Get all customers in leader's batch
      const leaderCustomers = await tx.leaderCustomerAssignment.findMany({
        where: { batchId: batch.id },
        select: { customerId: true },
      });

      // Get customers already assigned to groups
      const alreadyAssigned = await tx.groupCustomerAssignment.findMany({
        where: { batchId: batch.id },
        select: { customerId: true },
      });

      const assignedIds = new Set(alreadyAssigned.map((a: any) => a.customerId));
      const unassignedCustomers = leaderCustomers
        .filter((lc: any) => !assignedIds.has(lc.customerId))
        .map((lc: any) => lc.customerId);

      if (unassignedCustomers.length === 0) {
        return {
          message: "All customers are already assigned to groups",
          distributed: [],
          totalDistributed: 0,
        };
      }

      // Distribute evenly using round-robin
      const groupIds = groups.map((g: any) => g.id);
      const assignments: Array<{
        groupId: number;
        batchId: number;
        customerId: number;
        assignedBy: number;
        organizationId: number;
      }> = [];
      const distribution: Record<number, number> = {};

      unassignedCustomers.forEach((customerId: number, index: number) => {
        const groupIndex = index % groupIds.length;
        const groupId = groupIds[groupIndex];

        assignments.push({
          groupId,
          batchId: batch.id,
          customerId,
          assignedBy: leaderId,
          organizationId: 0, // Placeholder
        });

        distribution[groupId] = (distribution[groupId] || 0) + 1;
      });

      // Create all assignments
      await tx.groupCustomerAssignment.createMany({
        data: assignments,
        skipDuplicates: true,
      });

      // Build response with group names
      const distributionDetails = groups.map((g: any) => ({
        groupId: g.id,
        groupName: g.name,
        customersAssigned: distribution[g.id] || 0,
      }));

      return {
        message: "Customers auto-distributed to groups successfully",
        batchId: batch.id,
        totalDistributed: unassignedCustomers.length,
        groupCount: groups.length,
        distributed: distributionDetails,
      };
    });
  }

  // ==================== UNASSIGNED AGENTS (No Group) ====================

  /**
   * Get agents not assigned to any group
   */
  async getUnassignedAgents(prisma: PrismaClient, leaderId: number) {
    const agents = await prisma.teamMember.findMany({
      where: {
        leaderId,
        groupId: null,
      },
      include: {
        agent: {
          select: { id: true, userId: true, name: true, email: true, is_active: true },
        },
      },
    });

    return agents.map((tm: any) => tm.agent);
  }
}

export const groupService = new GroupService();
export default groupService;
