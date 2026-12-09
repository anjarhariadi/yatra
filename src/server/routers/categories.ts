import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "../trpc";
import { categorySchema } from "@/features/categories/validation";
import { TRPCError } from "@trpc/server";
import { Prisma, type Category } from "../../../prisma/generated/client";

export function serializeCategory(category: Category) {
  return {
    id: category.id,
    name: category.name,
    type: category.type,
    color: category.color,
    userId: category.userId,
    createdAt: category.createdAt.toISOString(),
    updatedAt: category.updatedAt.toISOString(),
  };
}

// @@unique([name, userId]) guards duplicates; a check-then-write would race
function rethrowDuplicateName(error: unknown): never {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  ) {
    throw new TRPCError({
      code: "CONFLICT",
      message: "Category with this name already exists",
    });
  }
  throw error;
}

const withWalletCount = {
  _count: { select: { wallets: true } },
} as const;

export const categoriesRouter = createTRPCRouter({
  getAll: protectedProcedure.query(async ({ ctx }) => {
    const categories = await ctx.db.category.findMany({
      where: { userId: ctx.user!.id },
      include: withWalletCount,
      orderBy: [{ type: "asc" }, { name: "asc" }],
    });

    return categories.map((category) => ({
      ...serializeCategory(category),
      _count: { wallets: category._count.wallets },
    }));
  }),

  getById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const category = await ctx.db.category.findFirst({
        where: { id: input.id, userId: ctx.user!.id },
        include: withWalletCount,
      });

      if (!category) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Category not found",
        });
      }

      return {
        ...serializeCategory(category),
        _count: { wallets: category._count.wallets },
      };
    }),

  create: protectedProcedure
    .input(categorySchema)
    .mutation(async ({ ctx, input }) => {
      const category = await ctx.db.category
        .create({
          data: {
            name: input.name,
            type: input.type,
            color: input.color,
            userId: ctx.user!.id,
          },
        })
        .catch(rethrowDuplicateName);

      return serializeCategory(category);
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        data: categorySchema.partial(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.category.findFirst({
        where: { id: input.id, userId: ctx.user!.id },
      });

      if (!existing) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Category not found",
        });
      }

      const category = await ctx.db.category
        .update({
          where: { id: input.id },
          data: {
            name: input.data.name,
            type: input.data.type,
            color: input.data.color,
          },
        })
        .catch(rethrowDuplicateName);

      return serializeCategory(category);
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.category.findFirst({
        where: { id: input.id, userId: ctx.user!.id },
        include: withWalletCount,
      });

      if (!existing) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Category not found",
        });
      }

      if (existing._count.wallets > 0) {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message: "Cannot delete category with associated wallets",
        });
      }

      await ctx.db.category.delete({ where: { id: input.id } });

      return { success: true };
    }),
});
