
import { Request, Response } from "express";
import { landlordUserService } from "./landlord-user.service";
import { sendSuccess, sendCreated } from "../../utils/sendResponse";
import { AppError } from "../../errors/AppError";

export class LandlordUserController {
  // Create Landlord User
  async create(req: Request, res: Response) {
    const { name, email, password, phone, roleId } = req.body;
    
    if (!name || !email || !roleId) {
        throw AppError.badRequest("Name, Email and Role ID are required");
    }

    const user = await landlordUserService.createLandlordUser({
        name,
        email,
        password,
        phone,
        roleId: parseInt(roleId)
    });

    sendCreated(res, "User created successfully", user);
  }

  // List Landlord Users
  async list(req: Request, res: Response) {
    const { search } = req.query;
    const users = await landlordUserService.listLandlordUsers(search as string);
    sendSuccess(res, "Users retrieved successfully", users);
  }
}

export const landlordUserController = new LandlordUserController();
