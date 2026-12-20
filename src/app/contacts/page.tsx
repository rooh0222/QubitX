"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Plus, Pencil, Trash2, Copy, Check, Users, X } from "lucide-react";
import { useAppStore } from "@/stores/app-store";
import { shortenAddress } from "@/lib/utils";
import type { Contact } from "@/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Input } from "@/components/ui/primitives";

export default function ContactsPage() {
  const contacts = useAppStore((s) => s.contacts);
  const addContact = useAppStore((s) => s.addContact);
  const updateContact = useAppStore((s) => s.updateContact);
  const deleteContact = useAppStore((s) => s.deleteContact);

  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const resetForm = () => {
    setName("");
    setAddress("");
    setNote("");
    setEditingId(null);
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const result = editingId
      ? updateContact(editingId, { name, address, note })
      : addContact({ name, address, note });
    if (!result.ok) {
      setError(result.error ?? "Failed to save contact.");
      return;
    }
    resetForm();
  };

  const startEdit = (c: Contact) => {
    setEditingId(c.id);
    setName(c.name);
    setAddress(c.address);
    setNote(c.note ?? "");
    setError(null);
  };

  const handleCopy = async (id: string, addr: string) => {
    await navigator.clipboard.writeText(addr);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Contacts</h1>
        <p className="text-sm text-[#A5B4C5]">
          Save validated EVM addresses locally in your browser. Never store private keys or sensitive notes.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1 h-fit">
          <CardHeader>
            <CardTitle>{editingId ? "Edit Contact" : "Add Contact"}</CardTitle>
            <CardDescription>
              Validated with strict checksum/EVM address rules and Zod.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="space-y-1">
                <label htmlFor="contact-name" className="text-xs font-medium text-[#A5B4C5]">
                  Name
                </label>
                <Input
                  id="contact-name"
                  placeholder="e.g. Testnet Faucet Backup"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="contact-address" className="text-xs font-medium text-[#A5B4C5]">
                  Address
                </label>
                <Input
                  id="contact-address"
                  placeholder="0x..."
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="font-mono text-xs"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="contact-note" className="text-xs font-medium text-[#A5B4C5]">
                  Note (Optional)
                </label>
                <Input
                  id="contact-note"
                  placeholder="Non-sensitive label"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>

              {error && (
                <p role="alert" className="rounded-xl border border-[#EF4444]/35 bg-[#EF4444]/10 p-2.5 text-xs text-[#FCA5A5]">
                  {error}
                </p>
              )}

              <div className="flex gap-2">
                <Button type="submit" className="flex-1">
                  {editingId ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                  {editingId ? "Save Changes" : "Add Contact"}
                </Button>
                {editingId && (
                  <Button type="button" variant="secondary" onClick={resetForm}>
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#00D4AA]" />
              Saved Addresses ({contacts.length})
            </CardTitle>
            <CardDescription>
              Persisted locally in your browser via validated localStorage.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {contacts.length === 0 ? (
              <div className="rounded-xl bg-[#101722] border border-[rgba(148,163,184,0.12)] p-8 text-center text-xs text-[#A5B4C5]">
                No contacts saved yet. Add an address to quickly select recipients when sending QMS.
              </div>
            ) : (
              <div className="space-y-2.5">
                {contacts.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-[rgba(148,163,184,0.14)] bg-[#101722] p-3.5"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white">{c.name}</div>
                      <div className="font-mono text-xs text-[#00D4AA] truncate">
                        {shortenAddress(c.address, 8)}
                      </div>
                      {c.note && <div className="text-[11px] text-[#718096] mt-0.5">{c.note}</div>}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleCopy(c.id, c.address)}
                        aria-label={`Copy ${c.name} address`}
                      >
                        {copiedId === c.id ? (
                          <Check className="h-3.5 w-3.5 text-[#10B981]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => startEdit(c)}
                        aria-label={`Edit ${c.name}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => deleteContact(c.id)}
                        className="hover:text-[#FCA5A5]"
                        aria-label={`Delete ${c.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                      <Link href="/send">
                        <Button size="sm" variant="secondary">Send</Button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
