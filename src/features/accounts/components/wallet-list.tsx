"use client";

import { useState } from "react";
import { ChevronRight, Plus, RefreshCw } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useQueryState } from "nuqs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { WalletForm } from "./wallet-form";
import { WalletFilters, WalletFiltersSheet } from "./wallet-filters";
import { trpc } from "@/lib/trpc/client";
import { cn, formatCurrency } from "@/lib/utils";
import { daysSince } from "@/lib/date-utils";
import { RecordForm } from "@/features/records";
import {
  categoryBadgeStyle,
  CATEGORY_TYPE_LABELS,
} from "@/features/categories/validation";
import { sortOptions } from "../query-state";

const STALE_DAYS = 30;
const relativeTime = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

function lastUpdatedLabel(lastRecordDate: string | null) {
  if (!lastRecordDate)
    return { prefix: "", text: "No records yet", stale: true };
  const days = daysSince(lastRecordDate);
  const text =
    days < 30
      ? relativeTime.format(-days, "day")
      : days < 365
        ? relativeTime.format(-Math.floor(days / 30), "month")
        : relativeTime.format(-Math.floor(days / 365), "year");
  return { prefix: "Updated ", text, stale: days > STALE_DAYS };
}

export function WalletList() {
  const [createOpen, setCreateOpen] = useState(false);
  const [recordWallet, setRecordWallet] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [sort] = useQueryState("sort", sortOptions.sort);
  const [category] = useQueryState("category", sortOptions.category);
  const [type] = useQueryState("type", sortOptions.type);
  const [q, setQ] = useQueryState("q", sortOptions.q);
  const search = q.trim().toLowerCase();

  const { data: wallets, isLoading } = trpc.accounts.getAll.useQuery();

  const filtered = (wallets ?? [])
    .filter((w) => category.length === 0 || category.includes(w.categoryId))
    .filter((w) => type.length === 0 || type.includes(w.category.type))
    .filter((w) => !search || w.name.toLowerCase().includes(search))
    .sort((a, b) => {
      const diff = (a.currentBalance ?? 0) - (b.currentBalance ?? 0);
      return sort === "asc" ? diff : -diff;
    });

  const filteredTotal = filtered.reduce(
    (sum, w) => sum + (w.currentBalance ?? 0),
    0,
  );

  const addWalletButton = (
    <Dialog open={createOpen} onOpenChange={setCreateOpen}>
      <DialogTrigger asChild>
        <Button size="sm" aria-label="Add Wallet">
          <Plus className="h-4 w-4 sm:mr-1" />
          <span className="hidden sm:inline">Add Wallet</span>
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create Wallet</DialogTitle>
        </DialogHeader>
        <WalletForm onSuccess={() => setCreateOpen(false)} />
      </DialogContent>
    </Dialog>
  );

  return (
    <div className="flex flex-col gap-4 lg:flex-row">
      <div className="flex-1 min-w-0 space-y-4">
        <div className="flex items-center gap-2">
          <WalletFiltersSheet />
          <Input
            type="search"
            placeholder="Search wallets..."
            aria-label="Search wallets"
            value={q}
            onChange={(e) => setQ(e.target.value || null)}
            className="h-8 min-w-0 flex-1"
          />
        </div>

        {wallets && (
          <div className="flex items-end justify-between gap-4 rounded-md border bg-sidebar px-4 py-3">
            <div>
              <p className="text-sm text-muted-foreground">Total</p>
              <p className="font-mono text-2xl font-semibold text-emerald-700 dark:text-emerald-400">
                {formatCurrency(filteredTotal)}
              </p>
            </div>
            <div className="flex flex-col items-end gap-2">
              {addWalletButton}
              <span className="text-sm text-muted-foreground">
                {filtered.length}/{wallets.length} wallets
              </span>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="space-y-1 rounded-md border">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 bg-muted animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <p className="text-muted-foreground text-center py-8">
            No wallets{" "}
            {wallets?.length
              ? "match your filters"
              : "yet. Create one to get started."}
          </p>
        ) : (
          <ItemGroup className=" space-y-3">
            {filtered.map((wallet) => {
              const updated = lastUpdatedLabel(wallet.lastRecordDate);
              return (
                // Stretched link: the Link's ::after covers the card, so the button can sit in the row without nesting inside <a>
                <Item
                  key={wallet.id}
                  size="sm"
                  className="relative bg-sidebar border hover:bg-accent/50 hover:border-foreground/25 has-[a:focus-visible]:border-ring has-[a:focus-visible]:ring-[3px] has-[a:focus-visible]:ring-ring/50"
                >
                  <ItemMedia
                    variant="image"
                    className={
                      wallet.imageUrl
                        ? "relative rounded-lg border bg-white [&_img]:object-contain [&_img]:p-1"
                        : "rounded-lg bg-muted"
                    }
                  >
                    {wallet.imageUrl ? (
                      <Image
                        unoptimized
                        src={wallet.imageUrl}
                        alt={wallet.name}
                        fill
                        sizes="40px"
                      />
                    ) : (
                      <span className="text-sm font-semibold text-muted-foreground">
                        {wallet.name.charAt(0).toUpperCase()}
                      </span>
                    )}
                  </ItemMedia>
                  <ItemContent>
                    <ItemTitle className="text-sm">
                      <Link
                        href={`/dashboard/accounts/${wallet.id}`}
                        className="outline-none after:absolute after:inset-0 after:rounded-md"
                      >
                        {wallet.name}
                      </Link>
                    </ItemTitle>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <ItemDescription
                        className="text-xs px-1.5 py-0.5 rounded-full border w-fit whitespace-nowrap"
                        style={categoryBadgeStyle(wallet.category.color)}
                      >
                        {wallet.category.name}
                      </ItemDescription>
                      <span className="hidden text-xs text-muted-foreground sm:inline">
                        {CATEGORY_TYPE_LABELS[wallet.category.type]}
                      </span>
                    </div>
                  </ItemContent>
                  <ItemActions>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Add balance record for ${wallet.name}`}
                      className="relative z-10 order-last transition-opacity lg:order-first lg:opacity-0 lg:group-hover/item:opacity-100 lg:focus-visible:opacity-100"
                      onClick={() =>
                        setRecordWallet({ id: wallet.id, name: wallet.name })
                      }
                    >
                      <RefreshCw className="size-4" />
                    </Button>
                    <div className="flex flex-col items-end gap-0.5">
                      <span className="font-mono text-sm font-medium">
                        {formatCurrency(wallet.currentBalance ?? 0)}
                      </span>
                      <span
                        className={cn(
                          "text-xs",
                          updated.stale
                            ? "text-amber-800 dark:text-amber-400"
                            : "text-muted-foreground",
                        )}
                      >
                        <span className="hidden sm:inline">
                          {updated.prefix}
                        </span>
                        {updated.text}
                      </span>
                    </div>
                    <ChevronRight
                      aria-hidden
                      className="hidden size-4 text-muted-foreground transition-opacity lg:block lg:opacity-0 lg:group-hover/item:opacity-100 lg:group-focus-within/item:opacity-100"
                    />
                  </ItemActions>
                </Item>
              );
            })}
          </ItemGroup>
        )}

        <Dialog
          open={recordWallet !== null}
          onOpenChange={(open) => !open && setRecordWallet(null)}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                Add Balance Record · {recordWallet?.name}
              </DialogTitle>
            </DialogHeader>
            {recordWallet && (
              <RecordForm
                walletId={recordWallet.id}
                onSuccess={() => setRecordWallet(null)}
              />
            )}
          </DialogContent>
        </Dialog>
      </div>

      <div className="hidden lg:block lg:w-72 shrink-0 lg:sticky lg:top-6 lg:self-start">
        <WalletFilters />
      </div>
    </div>
  );
}
