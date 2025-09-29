// backend/src/controllers/room.controller.ts
import { Request, Response } from 'express';
import prisma from '../utils/database';
import { roomCreateSchema } from '../schemas/room';

export const getAllRooms = async (req: Request, res: Response) => {
  try {
    const rooms = await prisma.room.findMany({
      orderBy: { roomId: 'asc' }
    });
    res.json(rooms);
  } catch (error) {
    console.error('Get rooms error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const createRoom = async (req: Request, res: Response) => {
  try {
    // 1. Validate input data
    const parsedData = roomCreateSchema.safeParse(req.body);
    if (!parsedData.success) {
      return res.status(400).json({ message: 'Invalid input data', errors: parsedData.error });
    }

    const { roomId, roomName } = parsedData.data;

    // 2. Check if room already exists
    const existingRoom = await prisma.room.findUnique({
      where: { roomId },
    });

    if (existingRoom) {
      return res.status(409).json({ message: 'Room with this ID already exists' });
    }

    // 3. Create the room
    const room = await prisma.room.create({
      data: { roomId, roomName },
    });

    res.status(201).json({
      message: 'Room created successfully',
      room,
    });
  } catch (error) {
    console.error('Create room error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};