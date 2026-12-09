import { z } from 'zod'
import { createTRPCRouter, protectedProcedure } from '../trpc'
import { recordSchema, recordUpdateSchema } from '@/features/records/validation'
import { TRPCError } from '@trpc/server'
import { encrypt, decrypt, deriveKey } from '@/lib/encryption'
import type { Record as RecordRow } from '../../../prisma/generated/client'

export function serializeRecord(record: RecordRow, key: Buffer) {
  return {
    id: record.id,
    amount: Number(decrypt(record.amount, key)),
    date: record.date.toISOString(),
    notes: record.notes ? decrypt(record.notes, key) : null,
    walletId: record.walletId,
    createdAt: record.createdAt.toISOString(),
  }
}

const walletNotFound = () =>
  new TRPCError({ code: 'NOT_FOUND', message: 'Wallet not found' })

// NOT_FOUND for missing and for other users' records alike, so ids don't leak
const recordNotFound = () =>
  new TRPCError({ code: 'NOT_FOUND', message: 'Record not found' })

export const recordsRouter = createTRPCRouter({
  create: protectedProcedure
    .input(recordSchema)
    .mutation(async ({ ctx, input }) => {
      const wallet = await ctx.db.wallet.findFirst({
        where: { id: input.walletId, userId: ctx.user!.id },
      })
      if (!wallet) throw walletNotFound()

      const key = deriveKey(ctx.user!.id).key

      const record = await ctx.db.record.create({
        data: {
          walletId: input.walletId,
          amount: encrypt(input.amount.toString(), key),
          date: new Date(input.date),
          notes: input.notes ? encrypt(input.notes, key) : null,
        },
      })

      return serializeRecord(record, key)
    }),

  getByWalletId: protectedProcedure
    .input(z.object({ walletId: z.string() }))
    .query(async ({ ctx, input }) => {
      const wallet = await ctx.db.wallet.findFirst({
        where: { id: input.walletId, userId: ctx.user!.id },
      })
      if (!wallet) throw walletNotFound()

      const key = deriveKey(ctx.user!.id).key

      const records = await ctx.db.record.findMany({
        where: { walletId: input.walletId },
        orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      })

      return records.map((r) => serializeRecord(r, key))
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        data: recordUpdateSchema,
      })
    )
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.record.findFirst({
        where: { id: input.id, wallet: { userId: ctx.user!.id } },
      })
      if (!existing) throw recordNotFound()

      const key = deriveKey(ctx.user!.id).key

      const updateData: {
        amount?: string
        date?: Date
        notes?: string | null
      } = {}

      if (input.data.amount !== undefined) {
        updateData.amount = encrypt(input.data.amount.toString(), key)
      }
      if (input.data.date !== undefined) {
        updateData.date = new Date(input.data.date)
      }
      if (input.data.notes !== undefined) {
        updateData.notes = input.data.notes ? encrypt(input.data.notes, key) : null
      }

      const record = await ctx.db.record.update({
        where: { id: input.id },
        data: updateData,
      })

      return serializeRecord(record, key)
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      // deleteMany accepts the relation filter, so ownership is checked in the same query
      const { count } = await ctx.db.record.deleteMany({
        where: { id: input.id, wallet: { userId: ctx.user!.id } },
      })
      if (count === 0) throw recordNotFound()

      return { success: true }
    }),
})
