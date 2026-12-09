import { z } from 'zod'

export const walletSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name too long'),
  categoryId: z.string().min(1, 'Category is required'),
  notes: z.string().max(500, 'Notes too long').optional(),
  // base64 of a 2MB file is ~2.8M chars; cap before the server decodes it
  image: z.string().max(3_000_000, 'Image too large').optional(),
  imageUrl: z
    .url({ protocol: /^https$/, error: 'Must be an https:// URL' })
    .or(z.literal(''))
    .optional(),
})

export type WalletInput = z.infer<typeof walletSchema>
