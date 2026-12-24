"use client";

import { useState, useRef } from "react";
import { Ban, Check, Pencil, Plus, Trash2 } from "lucide-react";
import { Halaman } from "@/components/app/Halaman";
import {
  DataTable,
  DataTableRef,
} from "@/components/scm-ui/Datatable/Datatable";
import { Button } from "@/components/ui/button";
import { TableRow, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import type { FetchResult } from "@/types/pagination";
import axiosInstance from "@/lib/axios";
import { Role, User } from "@/generated/prisma/client";
import { CreateUserDialog } from "./_components/CreateUserDialog";
import { EditUserDialog } from "./_components/EditUserDialog";
import { DeleteUserDialog } from "./_components/DeleteUserDialog";
import { PermissionGate } from "@/components/auth/PermissionGate";
import { usePermission } from "@/hooks/use-permission";
import { cn } from "@/lib/utils";

export default function UsersPage() {
  const tableRef = useRef<DataTableRef>(null);
  const { hasPermission } = usePermission();
  const adaAksi = hasPermission("user.edit") || hasPermission("user.delete");

  // Modal states
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  // Fetch users action for DataTable
  const fetchUsers = async (params: {
    page: number;
    pageSize: number;
    search: string;
    sortBy: string;
    sortOrder: "asc" | "desc";
  }): Promise<FetchResult<User & { role: Role }>> => {
    try {
      const response = await axiosInstance.get<
        FetchResult<User & { role: Role }>
      >("/api/users", {
        params: {
          page: params.page,
          limit: params.pageSize,
          search: params.search,
          sortBy: params.sortBy,
          sortOrder: params.sortOrder,
        },
      });

      return response.data;
    } catch (error) {
      console.error("Error fetching users:", error);
      throw error;
    }
  };

  // Handlers
  const invalidateTable = () => {
    tableRef.current?.invalidate();
  };

  const openEditModal = (user: User) => {
    setSelectedUser(user);
    setIsEditModalOpen(true);
  };

  const openDeleteDialog = (user: User) => {
    setSelectedUser(user);
    setIsDeleteDialogOpen(true);
  };

  return (
    <Halaman
      izin="user"
      judul="Pengguna"
      keterangan="Akun yang bisa masuk ke Jadwalin dan perannya."
      aksi={
        <PermissionGate permission="user.create">
          <Button onClick={() => setIsCreateModalOpen(true)}>
            <Plus />
            Tambah pengguna
          </Button>
        </PermissionGate>
      }
    >
      <div className="rounded-lg border bg-card p-4">
        <DataTable<User & { role: Role }>
          ref={tableRef}
          fetchAction={fetchUsers}
          queryKey="users"
          searchPlaceholder="Cari pengguna"
          columns={[
            { key: "username", label: "Username", sortable: true },
            { key: "name", label: "Nama", sortable: true },
            { key: "email", label: "Email", sortable: true },
            { key: "role", label: "Peran" },
            { key: "status", label: "Status" },
            ...(adaAksi ? [{ key: "actions", label: "Aksi", className: "w-px" }] : []),
          ]}
          rows={(users) =>
            users.map((user) => (
              <TableRow key={user.id}>
                <TableCell className="font-semibold">{user.username}</TableCell>
                <TableCell>{user.name || "-"}</TableCell>
                <TableCell className="text-muted-foreground">{user.email || "-"}</TableCell>
                <TableCell>
                  <Badge variant="secondary">{user.role.name}</Badge>
                </TableCell>
                <TableCell>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 whitespace-nowrap rounded-sm border px-2 py-0.5 text-xs font-semibold",
                      user.status ? "border-primary bg-accent text-primary" : "bg-muted text-muted-foreground",
                    )}
                  >
                    {user.status ? <Check className="size-3" aria-hidden /> : <Ban className="size-3" aria-hidden />}
                    {user.status ? "Aktif" : "Nonaktif"}
                  </span>
                </TableCell>
                {adaAksi && (
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <PermissionGate permission="user.edit">
                        <Button variant="ghost" size="icon" data-ikon onClick={() => openEditModal(user)} aria-label={`Ubah ${user.username}`}>
                          <Pencil />
                        </Button>
                      </PermissionGate>
                      <PermissionGate permission="user.delete">
                        <Button variant="ghost" size="icon" data-ikon onClick={() => openDeleteDialog(user)} aria-label={`Hapus ${user.username}`}>
                          <Trash2 className="text-destructive" />
                        </Button>
                      </PermissionGate>
                    </div>
                  </TableCell>
                )}
              </TableRow>
            ))
          }
        />
      </div>

      {/* Dialog dipasang saat dibuka agar isian lama tidak terbawa. */}
      {isCreateModalOpen && <CreateUserDialog open onOpenChange={setIsCreateModalOpen} onSuccess={invalidateTable} />}
      {isEditModalOpen && <EditUserDialog open onOpenChange={setIsEditModalOpen} user={selectedUser} onSuccess={invalidateTable} />}
      <DeleteUserDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen} user={selectedUser} onSuccess={invalidateTable} />
    </Halaman>
  );
}
