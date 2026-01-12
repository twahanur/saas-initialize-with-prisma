import { Request, Response, NextFunction } from 'express';
import { supportService } from './support.service';
import { TicketCategory, TicketPriority, TicketStatus } from '../../../node_modules/@prisma/client/landlord';
import { AppError } from '../../errors/AppError';

export class SupportController {
  
  /**
   * Create Ticket
   */
  async createTicket(req: Request, res: Response, next: NextFunction) {
    try {
      const { subject, category, priority, message } = req.body;
      
      const userId = (req.user as any).id;
      const organizationId = (req.user as any).organizationId;

      if (!organizationId) {
        throw AppError.badRequest("Organization context required");
      }

      const ticket = await supportService.createTicket({
        userId,
        organizationId,
        subject,
        initialMessage: message,
        category: category as TicketCategory || 'OTHER',
        priority: priority as TicketPriority || 'MEDIUM'
      });

      res.status(201).json({ success: true, message: "Ticket created", data: ticket });
    } catch (error) {
      next(error);
    }
  }

  /**
   * List Tickets
   */
  async getTickets(req: Request, res: Response, next: NextFunction) {
    try {
      const { status, priority, orgId } = req.query;
      const userId = (req.user as any).id;
      const role = (req.user as any).roles[0]?.name || (req.user as any).isSuperAdmin ? 'SUPER_ADMIN' : 'USER';
      const organizationId = (req.user as any).organizationId;

      const tickets = await supportService.getTickets(
        userId, 
        role, 
        organizationId, 
        {
          status: status as TicketStatus,
          priority: priority as TicketPriority,
          orgId: orgId ? Number(orgId) : undefined
        }
      );

      res.json({ success: true, data: tickets });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get Single Ticket
   */
  async getTicket(req: Request, res: Response, next: NextFunction) {
    try {
      const ticketId = Number(req.params.id);
      const userId = (req.user as any).id;
      const role = (req.user as any).roles[0]?.name || (req.user as any).isSuperAdmin ? 'SUPER_ADMIN' : 'USER';
      const organizationId = (req.user as any).organizationId;

      const ticket = await supportService.getTicketById(ticketId, userId, role, organizationId);
      res.json({ success: true, data: ticket });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Add Reply
   */
  async addReply(req: Request, res: Response, next: NextFunction) {
    try {
      const ticketId = Number(req.params.id);
      const { message } = req.body;
      const userId = (req.user as any).id;
      
      const reply = await supportService.addMessage(ticketId, userId, message);
      res.status(201).json({ success: true, message: "Reply added", data: reply });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update Status / Assign (Admin Only)
   */
  async updateTicket(req: Request, res: Response, next: NextFunction) {
    try {
      const ticketId = Number(req.params.id);
      const { status, assignedToId } = req.body;

      // Ensure only Super Admins can do this (Middleware check is robust, but adding check here for clarity)
      if (!(req.user as any).isSuperAdmin) {
        throw AppError.forbidden("Only admins can update ticket status");
      }

      const updated = await supportService.updateTicket(ticketId, {
        status: status as TicketStatus,
        assignedToId: assignedToId ? Number(assignedToId) : undefined
      });

      res.json({ success: true, message: "Ticket updated", data: updated });
    } catch (error) {
      next(error);
    }
  }
}

export const supportController = new SupportController();
