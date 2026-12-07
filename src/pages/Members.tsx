import { useEffect, useMemo, useState } from "react";
import {
	Plus,
	Search,
	Pencil,
	Trash2,
	Users,
	X,
	Mail,
	Phone,
} from "lucide-react";

import type { Member } from "../types";
import { storage } from "../services/storage";
import MemberForm from "../components/members/MemberForm";
import type { MemberFormData } from "../components/members/MemberForm";

export default function Members() {
	const [members, setMembers] = useState<Member[]>(() => storage.getMembers());

	const [search, setSearch] = useState("");
	const [showForm, setShowForm] = useState(false);
	const [editingMember, setEditingMember] = useState<Member | null>(null);

	useEffect(() => {
		storage.saveMembers(members);
	}, [members]);

	const filteredMembers = useMemo(() => {
		const searchTerm = search.toLowerCase();

		return members.filter((member) => {
			const fullName = `${member.firstName} ${member.lastName}`.toLowerCase();

			return (
				fullName.includes(searchTerm) ||
				member.email.toLowerCase().includes(searchTerm) ||
				member.phone.toLowerCase().includes(searchTerm)
			);
		});
	}, [members, search]);

	function openAddForm() {
		setEditingMember(null);
		setShowForm(true);
	}

	function openEditForm(member: Member) {
		setEditingMember(member);
		setShowForm(true);
	}

	function handleSaveMember(data: MemberFormData) {
		if (editingMember) {
			setMembers((current) =>
				current.map((member) =>
					member.id === editingMember.id ? { ...member, ...data } : member,
				),
			);
		} else {
			const newMember: Member = {
				id: crypto.randomUUID(),
				...data,
				registeredAt: new Date().toISOString(),
			};

			setMembers((current) => [...current, newMember]);
		}

		setShowForm(false);
		setEditingMember(null);
	}

	function handleDeleteMember(member: Member) {
		const activeBorrowings = storage
			.getBorrowings()
			.filter(
				(record) => record.memberId === member.id && record.returnedAt === null,
			);

		if (activeBorrowings.length > 0) {
			alert(
				"This member cannot be deleted while they have borrowed books that have not been returned.",
			);
			return;
		}

		const confirmed = window.confirm(
			`Are you sure you want to delete ${member.firstName} ${member.lastName}?`,
		);

		if (!confirmed) return;

		setMembers((current) => current.filter((item) => item.id !== member.id));
	}

	return (
		<div className="space-y-6">
			<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<h3 className="text-lg font-semibold text-[#312C2E]">
						Registered Members
					</h3>
					<p className="mt-1 text-sm text-slate-500">
						Register and manage your library members.
					</p>
				</div>

				<button
					onClick={openAddForm}
					className="flex items-center justify-center gap-2 rounded-lg bg-[#312C2E] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#494144]"
				>
					<Plus size={18} />
					Add Member
				</button>
			</div>

			<div className="rounded-xl border border-slate-200 bg-white p-4">
				<div className="relative">
					<Search
						size={18}
						className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
					/>

					<input
						type="text"
						value={search}
						onChange={(event) => setSearch(event.target.value)}
						placeholder="Search by name, email, or phone..."
						className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#A2D5C6]"
					/>
				</div>
			</div>

			<div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
				<div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
					<div>
						<h4 className="font-semibold text-[#312C2E]">All Members</h4>
						<p className="mt-1 text-xs text-slate-400">
							{filteredMembers.length} of {members.length} members
						</p>
					</div>

					<Users
						size={20}
						className="text-slate-400"
					/>
				</div>

				<div className="overflow-x-auto">
					<table className="w-full min-w-800px text-left text-sm">
						<thead className="bg-slate-50 text-xs uppercase text-slate-500">
							<tr>
								<th className="px-5 py-3 font-semibold">Member</th>
								<th className="px-5 py-3 font-semibold">Contact</th>
								<th className="px-5 py-3 font-semibold">Address</th>
								<th className="px-5 py-3 font-semibold">Date Registered</th>
								<th className="px-5 py-3 text-right font-semibold">Actions</th>
							</tr>
						</thead>

						<tbody className="divide-y divide-slate-100">
							{filteredMembers.map((member) => (
								<tr
									key={member.id}
									className="hover:bg-slate-50"
								>
									<td className="px-5 py-4">
										<p className="font-medium text-[#312C2E]">
											{member.firstName} {member.lastName}
										</p>
										<p className="mt-1 text-xs text-slate-400">Member</p>
									</td>

									<td className="px-5 py-4">
										<div className="flex items-center gap-2 text-slate-500">
											<Mail size={14} />
											{member.email}
										</div>
										<div className="mt-2 flex items-center gap-2 text-xs text-slate-400">
											<Phone size={14} />
											{member.phone}
										</div>
									</td>

									<td className="max-w-xs px-5 py-4 text-slate-500">
										<p className="truncate">{member.address}</p>
									</td>

									<td className="px-5 py-4 text-slate-500">
										{new Date(member.registeredAt).toLocaleDateString()}
									</td>

									<td className="px-5 py-4">
										<div className="flex justify-end gap-2">
											<button
												onClick={() => openEditForm(member)}
												title="Edit member"
												className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-[#312C2E]"
											>
												<Pencil size={17} />
											</button>

											<button
												onClick={() => handleDeleteMember(member)}
												title="Delete member"
												className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"
											>
												<Trash2 size={17} />
											</button>
										</div>
									</td>
								</tr>
							))}

							{filteredMembers.length === 0 && (
								<tr>
									<td
										colSpan={5}
										className="px-5 py-12 text-center"
									>
										<Users
											size={32}
											className="mx-auto text-slate-300"
										/>
										<p className="mt-3 font-medium text-slate-600">
											No members found
										</p>
										<p className="mt-1 text-sm text-slate-400">
											Try another search or register a new member.
										</p>
									</td>
								</tr>
							)}
						</tbody>
					</table>
				</div>
			</div>

			{showForm && (
				<div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
					<div className="my-auto w-full max-w-2xl rounded-xl bg-white shadow-xl">
						<div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
							<div>
								<h3 className="text-lg font-semibold text-[#312C2E]">
									{editingMember ? "Edit Member" : "Register New Member"}
								</h3>
								<p className="mt-1 text-sm text-slate-500">
									Enter the member's information below.
								</p>
							</div>

							<button
								onClick={() => setShowForm(false)}
								className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
								aria-label="Close form"
							>
								<X size={20} />
							</button>
						</div>

						<div className="p-6">
							<MemberForm
								initialData={editingMember ?? undefined}
								onSubmit={handleSaveMember}
								onCancel={() => setShowForm(false)}
							/>
						</div>
					</div>
				</div>
			)}
		</div>
	);
}
