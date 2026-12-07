import { useEffect, useState } from "react";
import { BookOpen, Users, BookMarked, AlertCircle, Clock } from "lucide-react";

import type { Book, Member, BorrowingRecord } from "../types";
import { storage } from "../services/storage";

interface DashboardStats {
	totalBooks: number;
	totalMembers: number;
	borrowedBooks: number;
	overdueBooks: number;
}

function getToday(): string {
	const today = new Date();
	const year = today.getFullYear();
	const month = String(today.getMonth() + 1).padStart(2, "0");
	const day = String(today.getDate()).padStart(2, "0");

	return `${year}-${month}-${day}`;
}

export default function Dashboard() {
	const [books, setBooks] = useState<Book[]>(() => storage.getBooks());
	const [members, setMembers] = useState<Member[]>(() => storage.getMembers());
	const [records, setRecords] = useState<BorrowingRecord[]>(() =>
		storage.getBorrowings(),
	);

	useEffect(() => {
		function refreshData() {
			setBooks(storage.getBooks());
			setMembers(storage.getMembers());
			setRecords(storage.getBorrowings());
		}

		window.addEventListener("focus", refreshData);
		window.addEventListener("openbooks-data-updated", refreshData);

		return () => {
			window.removeEventListener("focus", refreshData);
			window.removeEventListener("openbooks-data-updated", refreshData);
		};
	}, []);

	const today = getToday();

	const stats: DashboardStats = {
		totalBooks: books.reduce((total, book) => total + book.quantity, 0),
		totalMembers: members.length,
		borrowedBooks: records.filter((record) => !record.returnedAt).length,
		overdueBooks: records.filter(
			(record) => !record.returnedAt && record.dueDate < today,
		).length,
	};

	const recentRecords = [...records]
		.sort(
			(a, b) =>
				new Date(b.borrowedAt).getTime() - new Date(a.borrowedAt).getTime(),
		)
		.slice(0, 5);

	const statistics = [
		{
			label: "Total Books",
			value: stats.totalBooks,
			description: "Total copies in the collection",
			icon: BookOpen,
			color: "bg-blue-50 text-blue-600",
		},
		{
			label: "Registered Members",
			value: stats.totalMembers,
			description: "Total registered members",
			icon: Users,
			color: "bg-purple-50 text-purple-600",
		},
		{
			label: "Borrowed Books",
			value: stats.borrowedBooks,
			description: "Currently checked out",
			icon: BookMarked,
			color: "bg-amber-50 text-amber-600",
		},
		{
			label: "Overdue Books",
			value: stats.overdueBooks,
			description: "Past their due date",
			icon: AlertCircle,
			color: "bg-red-50 text-red-600",
		},
	];

	return (
		<div className="space-y-8">
			<section>
				<h3 className="text-lg font-semibold text-[#312C2E]">Overview</h3>
				<p className="mt-1 text-sm text-slate-500">
					Here's a summary of your library's current activity.
				</p>
			</section>
			<section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
				{statistics.map((stat) => {
					const Icon = stat.icon;

					return (
						<div
							key={stat.label}
							className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
						>
							<div className="flex items-center justify-between">
								<div>
									<p className="text-sm font-medium text-slate-500">
										{stat.label}
									</p>
									<p className="mt-3 text-3xl font-bold text-[#312C2E]">
										{stat.value}
									</p>
								</div>

								<div className={`rounded-xl p-3 ${stat.color}`}>
									<Icon size={23} />
								</div>
							</div>

							<p className="mt-4 text-xs text-slate-400">{stat.description}</p>
						</div>
					);
				})}
			</section>
			<section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
				<div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
					<div>
						<h3 className="font-semibold text-[#312C2E]">
							Recent Borrowing Activity
						</h3>
						<p className="mt-1 text-xs text-slate-400">
							Latest library transactions
						</p>
					</div>

					<Clock
						size={20}
						className="text-slate-400"
					/>
				</div>
				{recentRecords.length > 0 ? (
					<div className="divide-y divide-slate-100">
						{recentRecords.map((record) => {
							const book = books.find((item) => item.id === record.bookId);

							const member = members.find(
								(item) => item.id === record.memberId,
							);

							const status = record.returnedAt
								? "Returned"
								: record.dueDate < today
									? "Overdue"
									: "Borrowed";

							return (
								<div
									key={record.id}
									className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
								>
									<div>
										<p className="font-medium text-[#312C2E]">
											{book?.title ?? "Unknown Book"}
										</p>
										<p className="mt-1 text-xs text-slate-400">
											Borrowed by{" "}
											{member
												? `${member.firstName} ${member.lastName}`
												: "Unknown Member"}
										</p>
									</div>

									<div className="flex items-center gap-3">
										<span
											className={`rounded-full px-2.5 py-1 text-xs font-medium ${
												status === "Returned"
													? "bg-green-50 text-green-700"
													: status === "Overdue"
														? "bg-red-50 text-red-700"
														: "bg-amber-50 text-amber-700"
											}`}
										>
											{status}
										</span>
										<span className="text-xs text-slate-400">
											{new Date(record.borrowedAt).toLocaleDateString()}
										</span>
									</div>
								</div>
							);
						})}
					</div>
				) : (
					<div className="px-5 py-12 text-center">
						<BookMarked
							size={32}
							className="mx-auto text-slate-300"
						/>
						<p className="mt-3 font-medium text-slate-600">
							No borrowing activity yet
						</p>
						<p className="mt-1 text-sm text-slate-400">
							Transactions will appear here once books are borrowed.
						</p>
					</div>
				)}
			</section>
			<section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
				<div className="flex items-center gap-3">
					<div className="rounded-lg bg-[#A2D5C6]/30 p-3 text-[#312C2E]">
						<BookOpen size={22} />
					</div>

					<div>
						<h3 className="font-semibold text-[#312C2E]">
							Welcome to OpenBooks
						</h3>
						<p className="mt-1 text-sm text-slate-500">
							Your library collection currently contains {stats.totalBooks} book
							copies across {books.length} titles.
						</p>
					</div>
				</div>
			</section>
		</div>
	);
}
