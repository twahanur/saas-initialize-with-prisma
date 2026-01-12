import prisma from '../../config/database';
import { AppError } from '../../errors/AppError';
import { TicketCategory, TicketPriority, TicketStatus } from '../../../node_modules/@prisma/client/landlord';

// Prisma client generated correctly now


export class SupportService {
  /**
   * Create a new Support Ticket
   */
  async createTicket(data: {
    userId: number;
    organizationId: number; // For Tenants
    subject: string;
    category: TicketCategory;
    priority: TicketPriority;
    initialMessage: string;
  }) {
    const ticket = await prisma.supportTicket.create({
      data: {
        subject: data.subject,
        category: data.category,
        priority: data.priority,
        organizationId: data.organizationId,
        createdById: data.userId,
        status: 'OPEN',
        messages: {
          create: {
            senderId: data.userId,
            message: data.initialMessage,
            isInternal: false
          }
        }
      },
      include: {
        messages: true,
        creator: { select: { name: true, email: true } }
      }
    });

    return ticket;
  }

  /**
   * Get all tickets (with filters)
   * - Landlord Admins: access all (optionally filtered by orgId)
   * - Tenants: access only their organization's tickets
   */
  async getTickets(
    userId: number, 
    role: string, 
    organizationId: number | null, 
    filter: { status?: TicketStatus, priority?: TicketPriority, orgId?: number }
  ) {
    const isSuperAdmin = role === 'SUPER_ADMIN';

    // Base query
    const where: any = {};

    if (!isSuperAdmin) {
      // Tenants see only their own org's tickets
      if (!organizationId) throw AppError.forbidden("Organization context required");
      where.organizationId = organizationId;
    } else {
      // Admin filter by Org
      if (filter.orgId) {
        where.organizationId = filter.orgId;
      }
    }

    if (filter.status) where.status = filter.status;
    if (filter.priority) where.priority = filter.priority;

    return prisma.supportTicket.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      include: {
        organization: { select: { name: true, slug: true } },
        creator: { select: { name: true } },
        assignee: { select: { name: true } },
        _count: { select: { messages: true } }
      }
    });
  }

  /**
   * Get Ticket Details
   */
  async getTicketById(ticketId: number, userId: number, role: string, organizationId: number | null) {
    const isSuperAdmin = role === 'SUPER_ADMIN';

    const ticket = await prisma.supportTicket.findUnique({
      where: { id: ticketId },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
          include: { sender: { select: { id: true, name: true, avatar_secure_url: true } } }
        },
        organization: { select: { id: true, name: true } },
        creator: { select: { id: true, name: true, email: true } },
        assignee: { select: { id: true, name: true } }
      }
    });

    if (!ticket) throw AppError.notFound("Ticket not found");

    if (!isSuperAdmin && ticket.organizationId !== organizationId) {
      throw AppError.forbidden("You do not have permission to view this ticket");
    }

    return ticket;
  }

  /**
   * Close or Update Ticket Status
   */
  async updateTicket(
    ticketId: number, 
    data: { status?: TicketStatus, assignedToId?: number }
  ) {
    // Only admins usually update status/assign
    // Validation handled in controller/permissions
    return prisma.supportTicket.update({
      where: { id: ticketId },
      data: {
        ...data,
        updatedAt: new Date(),
        closedAt: data.status === 'CLOSED' ? new Date() : undefined
      }
    });
  }

  /**
   * Add a Message (Reply)
   */
  async addMessage(
    ticketId: number, 
    userId: number, 
    message: string, 
    options: { isInternal?: boolean } = {}
  ) {
    const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw AppError.notFound("Ticket not found");

    // Re-open ticket if closed and customer replies
    const shouldReopen = ticket.status === 'RESOLVED' || ticket.status === 'CLOSED';
    
    // Create Message
    const newMessage = await prisma.supportMessage.create({
      data: {
        ticketId,
        senderId: userId,
        message,
        isInternal: options.isInternal || false
      }
    });

    // Update Ticket Timestamp & Status
    await prisma.supportTicket.update({
      where: { id: ticketId },
      data: {
        updatedAt: new Date(),
        status: shouldReopen ? 'OPEN' : undefined // Basic re-open logic
      }
    });

    return newMessage;
  }
}

export const supportService = new SupportService();
