import type {Prisma} from "@/generated/prisma-admin";
import {prisma} from "@/lib/prisma";

type DatabaseClient=typeof prisma|Prisma.TransactionClient;

export async function createAuditEntry(
  database:DatabaseClient,
  actorId:string,
  action:string,
  entityType:string,
  entityId:string,
  metadata?:Prisma.InputJsonValue
) {
  return database.auditLog.create({
    data:{actorId,action,entityType,entityId,metadata},
  });
}

export async function createNotification(
  database:DatabaseClient,
  userId:string,
  title:string,
  message:string,
  transferId?:string
) {
  return database.notification.create({
    data:{userId,title,message,transferId},
  });
}
