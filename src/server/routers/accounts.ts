import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "../trpc";
import { walletSchema } from "@/features/accounts/validation";
import { TRPCError } from "@trpc/server";
import { saveImage, deleteImage } from "@/lib/storage";
import { encrypt, decrypt, deriveKey } from "@/lib/encryption";
import { serializeCategory } from "./categories";
import { serializeRecord } from "./records";
import type { Category, Wallet } from "../../../prisma/generated/client";

function serializeWallet(wallet: Wallet & { category: Category }, key: Buffer) {
  return {
    id: wallet.id,
    name: wallet.name,
    notes: wallet.notes ? decrypt(wallet.notes, key) : null,
    imageUrl: wallet.imageUrl,
    userId: wallet.userId,
    categoryId: wallet.categoryId,
    category: serializeCategory(wallet.category),
    createdAt: wallet.createdAt.toISOString(),
    updatedAt: wallet.updatedAt.toISOString(),
  };
}

async function uploadWalletImage(
  imageBase64: string,
  walletId: string,
): Promise<string> {
  const buffer = Buffer.from(imageBase64, "base64");
  const url = await saveImage(buffer, walletId);
  return `${url}?t=${Date.now()}`;
}

export const accountsRouter = createTRPCRouter({
  getAll: protectedProcedure.query(async ({ ctx }) => {
    const key = deriveKey(ctx.user!.id).key;

    const wallets = await ctx.db.wallet.findMany({
      where: {
        userId: ctx.user!.id,
      },
      include: {
        category: true,
        records: {
          orderBy: [{ date: "desc" }, { createdAt: "desc" }],
          take: 1,
        },
        _count: {
          select: { records: true },
        },
      },
      orderBy: {
        name: "asc",
      },
    });

    return wallets.map((wallet) => ({
      ...serializeWallet(wallet, key),
      currentBalance: wallet.records[0]?.amount
        ? Number(decrypt(wallet.records[0].amount, key))
        : 0,
      lastRecordDate: wallet.records[0]?.date.toISOString() ?? null,
      _count: {
        records: wallet._count.records,
      },
    }));
  }),

  getById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const key = deriveKey(ctx.user!.id).key;

      const wallet = await ctx.db.wallet.findFirst({
        where: {
          id: input.id,
          userId: ctx.user!.id,
        },
        include: {
          category: true,
          records: {
            orderBy: [{ date: "desc" }, { createdAt: "desc" }],
          },
        },
      });

      if (!wallet) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Wallet not found",
        });
      }

      return {
        ...serializeWallet(wallet, key),
        records: wallet.records.map((r) => serializeRecord(r, key)),
        currentBalance: wallet.records[0]?.amount
          ? Number(decrypt(wallet.records[0].amount, key))
          : 0,
      };
    }),

  create: protectedProcedure
    .input(walletSchema)
    .mutation(async ({ ctx, input }) => {
      const key = deriveKey(ctx.user!.id).key;

      const category = await ctx.db.category.findFirst({
        where: {
          id: input.categoryId,
          userId: ctx.user!.id,
        },
      });

      if (!category) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Category not found",
        });
      }

      const encryptedNotes = input.notes ? encrypt(input.notes, key) : null;

      const wallet = await ctx.db.wallet.create({
        data: {
          name: input.name,
          categoryId: input.categoryId,
          notes: encryptedNotes,
          userId: ctx.user!.id,
        },
        include: {
          category: true,
        },
      });

      let imageUrl: string | null = null;
      if (input.imageUrl) {
        imageUrl = input.imageUrl;
      } else if (input.image) {
        imageUrl = await uploadWalletImage(input.image, wallet.id);
      }

      if (imageUrl) {
        await ctx.db.wallet.update({
          where: { id: wallet.id },
          data: { imageUrl },
        });
      }

      return { ...serializeWallet(wallet, key), imageUrl };
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        data: walletSchema.partial(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const key = deriveKey(ctx.user!.id).key;

      const existing = await ctx.db.wallet.findFirst({
        where: {
          id: input.id,
          userId: ctx.user!.id,
        },
      });

      if (!existing) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Wallet not found",
        });
      }

      if (input.data.categoryId) {
        const category = await ctx.db.category.findFirst({
          where: {
            id: input.data.categoryId,
            userId: ctx.user!.id,
          },
        });

        if (!category) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Category not found",
          });
        }
      }

      let imageUrl = existing.imageUrl;
      if (input.data.imageUrl) {
        // Clean up old local file if switching to a URL
        if (existing.imageUrl && existing.imageUrl.startsWith('/api/files/')) {
          await deleteImage(existing.imageUrl);
        }
        imageUrl = input.data.imageUrl;
      } else if (input.data.image) {
        // Clean up old local file before uploading new one
        if (existing.imageUrl && existing.imageUrl.startsWith('/api/files/')) {
          await deleteImage(existing.imageUrl);
        }
        imageUrl = await uploadWalletImage(input.data.image, input.id);
      }

      const updateData: {
        name?: string;
        categoryId?: string;
        notes?: string | null;
        imageUrl?: string | null;
      } = {};

      if (input.data.name !== undefined) {
        updateData.name = input.data.name;
      }
      if (input.data.categoryId !== undefined) {
        updateData.categoryId = input.data.categoryId;
      }
      if (input.data.notes !== undefined) {
        updateData.notes = input.data.notes
          ? encrypt(input.data.notes, key)
          : null;
      }
      if (imageUrl !== existing.imageUrl) {
        updateData.imageUrl = imageUrl;
      }

      const wallet = await ctx.db.wallet.update({
        where: {
          id: input.id,
        },
        data: updateData,
        include: {
          category: true,
        },
      });

      return serializeWallet(wallet, key);
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.wallet.findFirst({
        where: {
          id: input.id,
          userId: ctx.user!.id,
        },
      });

      if (!existing) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Wallet not found",
        });
      }

      await ctx.db.wallet.delete({
        where: {
          id: input.id,
        },
      });

      if (existing.imageUrl && existing.imageUrl.startsWith('/api/files/')) {
        await deleteImage(existing.imageUrl);
      }

      return { success: true };
    }),
});
