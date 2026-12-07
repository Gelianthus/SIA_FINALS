import type { FormEvent } from "react";
import { useEffect, useMemo, useState } from "react";
import {
	Plus,
	Search,
	BookOpen,
	RotateCcw,
	ArrowLeftRight,
	X,
} from "lucide-react";

import type { Book, Member, BorrowingRecord } from "../types";
import { storage } from "../services/storage";

type Filter = "all" | "borrowed" | "overdue" | "returned";

function getToday(): string {
	const today = new Date();
	const year = today.getFullYear();
	const month = String(today.getMonth() + 1).padStart(2, "0");
	const day = String(today.getDate()).padStart(2, "0");

	return `${year}-${month}-${day}`;
}

function getBorrowingStatus(
	record: BorrowingRecord,
): "borrowed" | "overdue" | "returned" {
	if (record.returnedAt) {
		return "returned";
	}

	return record.dueDate < getToday() ? "overdue" : "borrowed";
}

export default function Borrowing() {
	const [books, setBooks] = useState<Book[]>(() => storage.getBooks());
	const [members] = useState<Member[]>(() => storage.getMembers());
	const [records, setRecords] = useState<BorrowingRecord[]>(() =>
		storage.getBorrowings(),
	);

	const [search, setSearch] = useState("");
	const [filter, setFilter] = useState<Filter>("all");
	const [showForm, setShowForm] = useState(false);

	const [bookId, setBookId] = useState("");
	const [memberId, setMemberId] = useState("");
	const [dueDate, setDueDate] = useState("");

	useEffect(() => {
		storage.saveBooks(books);
	}, [books]);

	useEffect(() => {
		storage.saveBorrowings(records);
	}, [records]);

	const availableBooks = useMemo(
		() => books.filter((book) => book.availableCopies > 0),
		[books],
	);

	const filteredRecords = useMemo(() => {
		const searchTerm = search.toLowerCase();

		return records.filter((record) => {
			const book = books.find((item) => item.id === record.bookId);
			const member = members.find((item) => item.id === record.memberId);

			const bookTitle = book?.title.toLowerCase() ?? "";
			const memberName = member
				? `${member.firstName} ${member.lastName}`.toLowerCase()
				: "";

			const matchesSearch =
				bookTitle.includes(searchTerm) || memberName.includes(searchTerm);

			const status = getBorrowingStatus(record);
			const matchesFilter = filter === "all" || status === filter;

			return matchesSearch && matchesFilter;
		});
	}, [records, books, members, search, filter]);

	function openCheckoutForm() {
		setBookId("");
		setMemberId("");
		setDueDate("");
		setShowForm(true);
	}

	function handleCheckout(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();

		const selectedBook = books.find((book) => book.id === bookId);

		if (!selectedBook || selectedBook.availableCopies <= 0) {
			alert("This book is no longer available.");
			return;
		}

		if (!members.some((member) => member.id === memberId)) {
			alert("Please select a valid member.");
			return;
		}

		if (!dueDate || dueDate < getToday()) {
			alert("The due date must be today or a future date.");
			return;
		}

		const newRecord: BorrowingRecord = {
			id: crypto.randomUUID(),
			bookId,
			memberId,
			borrowedAt: new Date().toISOString(),
			dueDate,
			returnedAt: null,
			status: "borrowed",
		};

		setBooks((current) =>
			current.map((book) =>
				book.id === bookId
					? { ...book, availableCopies: book.availableCopies - 1 }
					: book,
			),
		);

		setRecords((current) => [...current, newRecord]);
		setShowForm(false);
	}

	function handleReturn(record: BorrowingRecord) {
		if (record.returnedAt) {
			return;
		}

		const confirmed = window.confirm(
			"Are you sure you want to mark this book as returned?",
		);

		if (!confirmed) {
			return;
		}

		setBooks((current) =>
			current.map((book) =>
				book.id === record.bookId
					? {
							...book,
							availableCopies: Math.min(
								book.availableCopies + 1,
								book.quantity,
							),
						}
					: book,
			),
		);

		setRecords((current) =>
			current.map((item) =>
				item.id === record.id
					? {
							...item,
							returnedAt: new Date().toISOString(),
							status: "returned",
						}
					: item,
			),
		);
	}

	function getStatusStyle(status: string) {
		switch (status) {
			case "returned":
				return "bg-green-50 text-green-700";
			case "overdue":
				return "bg-red-50 text-red-700";
			default:
				return "bg-amber-50 text-amber-700";
		}
	}

	const activeCount = records.filter(
		(record) => getBorrowingStatus(record) === "borrowed",
	).length;

	const overdueCount = records.filter(
		(record) => getBorrowingStatus(record) === "overdue",
	).length;

	const returnedCount = records.filter(
		(record) => getBorrowingStatus(record) === "returned",
	).length;

	return (
		<div className="space-y-6">
			{/* Page heading */}
			<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<h3 className="text-lg font-semibold text-[#312C2E]">
						Borrowing Records
					</h3>
					<p className="mt-1 text-sm text-slate-500">
						Manage book checkouts, returns, and due dates.
					</p>
				</div>

				<button
					onClick={openCheckoutForm}
					disabled={availableBooks.length === 0 || members.length === 0}
					className="flex items-center justify-center gap-2 rounded-lg bg-[#312C2E] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#494144] disabled:cursor-not-allowed disabled:opacity-50"
				>
					<Plus size={18} />
					New Checkout
				</button>
			</div>

			{/* Summary cards */}
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
				<div className="rounded-xl border border-slate-200 bg-white p-5">
					<p className="text-sm text-slate-500">Currently Borrowed</p>
					<p className="mt-2 text-2xl font-bold text-[#312C2E]">
						{activeCount}
					</p>
				</div>

				<div className="rounded-xl border border-slate-200 bg-white p-5">
					<p className="text-sm text-slate-500">Overdue</p>
					<p className="mt-2 text-2xl font-bold text-red-600">{overdueCount}</p>
				</div>

				<div className="rounded-xl border border-slate-200 bg-white p-5">
					<p className="text-sm text-slate-500">Returned</p>
					<p className="mt-2 text-2xl font-bold text-green-600">
						{returnedCount}
					</p>
				</div>
			</div>

			{/* Search and filters */}
			<div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row">
				<div className="relative flex-1">
					<Search
						size={18}
						className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
					/>

					<input
						value={search}
						onChange={(event) => setSearch(event.target.value)}
						placeholder="Search by book or member..."
						className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#A2D5C6]"
					/>
				</div>

				<select
					value={filter}
					onChange={(event) => setFilter(event.target.value as Filter)}
					className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-600 outline-none focus:border-[#A2D5C6]"
				>
					<option value="all">All Records</option>
					<option value="borrowed">Borrowed</option>
					<option value="overdue">Overdue</option>
					<option value="returned">Returned</option>
				</select>
			</div>

			{/* Borrowing table */}
			<div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
				<div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
					<div>
						<h4 className="font-semibold text-[#312C2E]">
							Transaction History
						</h4>
						<p className="mt-1 text-xs text-slate-400">
							{filteredRecords.length} records
						</p>
					</div>

					<ArrowLeftRight
						size={20}
						className="text-slate-400"
					/>
				</div>

				<div className="overflow-x-auto">
					<table className="w-full min-w-850px text-left text-sm">
						<thead className="bg-slate-50 text-xs uppercase text-slate-500">
							<tr>
								<th className="px-5 py-3 font-semibold">Book</th>
								<th className="px-5 py-3 font-semibold">Member</th>
								<th className="px-5 py-3 font-semibold">Borrowed Date</th>
								<th className="px-5 py-3 font-semibold">Due Date</th>
								<th className="px-5 py-3 font-semibold">Status</th>
								<th className="px-5 py-3 text-right font-semibold">Action</th>
							</tr>
						</thead>

						<tbody className="divide-y divide-slate-100">
							{filteredRecords.map((record) => {
								const book = books.find((item) => item.id === record.bookId);

								const member = members.find(
									(item) => item.id === record.memberId,
								);

								const status = getBorrowingStatus(record);

								return (
									<tr
										key={record.id}
										className="hover:bg-slate-50"
									>
										<td className="px-5 py-4">
											<p className="font-medium text-[#312C2E]">
												{book?.title ?? "Unknown Book"}
											</p>
											<p className="mt-1 text-xs text-slate-400">
												{book?.author ?? "Book record unavailable"}
											</p>
										</td>

										<td className="px-5 py-4 text-slate-600">
											{member
												? `${member.firstName} ${member.lastName}`
												: "Unknown Member"}
										</td>

										<td className="px-5 py-4 text-slate-500">
											{new Date(record.borrowedAt).toLocaleDateString()}
										</td>

										<td className="px-5 py-4 text-slate-500">
											{new Date(
												`${record.dueDate}T00:00:00`,
											).toLocaleDateString()}
										</td>

										<td className="px-5 py-4">
											<span
												className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${getStatusStyle(status)}`}
											>
												{status}
											</span>
										</td>

										<td className="px-5 py-4">
											<div className="flex justify-end">
												{status !== "returned" && (
													<button
														onClick={() => handleReturn(record)}
														title="Process return"
														className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-green-700 hover:bg-green-50"
													>
														<RotateCcw size={15} />
														Return
													</button>
												)}
											</div>
										</td>
									</tr>
								);
							})}

							{filteredRecords.length === 0 && (
								<tr>
									<td
										colSpan={6}
										className="px-5 py-12 text-center"
									>
										<BookOpen
											size={32}
											className="mx-auto text-slate-300"
										/>
										<p className="mt-3 font-medium text-slate-600">
											No borrowing records found
										</p>
										<p className="mt-1 text-sm text-slate-400">
											Create a checkout to get started.
										</p>
									</td>
								</tr>
							)}
						</tbody>
					</table>
				</div>
			</div>

			{/* Checkout modal */}
			{showForm && (
				<div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
					<div className="my-auto w-full max-w-lg rounded-xl bg-white shadow-xl">
						<div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
							<div>
								<h3 className="text-lg font-semibold text-[#312C2E]">
									New Book Checkout
								</h3>
								<p className="mt-1 text-sm text-slate-500">
									Select a book, member, and due date.
								</p>
							</div>

							<button
								onClick={() => setShowForm(false)}
								className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
								aria-label="Close checkout form"
							>
								<X size={20} />
							</button>
						</div>

						<form
							onSubmit={handleCheckout}
							className="space-y-5 p-6"
						>
							<div>
								<label className="mb-1.5 block text-sm font-medium text-slate-700">
									Select Book
								</label>

								<select
									required
									value={bookId}
									onChange={(event) => setBookId(event.target.value)}
									className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#A2D5C6]"
								>
									<option value="">Choose a book</option>
									{availableBooks.map((book) => (
										<option
											key={book.id}
											value={book.id}
										>
											{book.title} ({book.availableCopies} available)
										</option>
									))}
								</select>
							</div>

							<div>
								<label className="mb-1.5 block text-sm font-medium text-slate-700">
									Select Member
								</label>

								<select
									required
									value={memberId}
									onChange={(event) => setMemberId(event.target.value)}
									className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#A2D5C6]"
								>
									<option value="">Choose a member</option>
									{members.map((member) => (
										<option
											key={member.id}
											value={member.id}
										>
											{member.firstName} {member.lastName}
										</option>
									))}
								</select>
							</div>

							<div>
								<label className="mb-1.5 block text-sm font-medium text-slate-700">
									Due Date
								</label>

								<input
									required
									type="date"
									min={getToday()}
									value={dueDate}
									onChange={(event) => setDueDate(event.target.value)}
									className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#A2D5C6]"
								/>
							</div>

							<div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
								<button
									type="button"
									onClick={() => setShowForm(false)}
									className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
								>
									Cancel
								</button>

								<button
									type="submit"
									className="rounded-lg bg-[#312C2E] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#494144]"
								>
									Confirm Checkout
								</button>
							</div>
						</form>
					</div>
				</div>
			)}
		</div>
	);
}
