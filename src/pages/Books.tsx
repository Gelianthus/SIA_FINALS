import { useEffect, useMemo, useState } from "react";
import { Plus, Search, Pencil, Trash2, BookOpen, X } from "lucide-react";

import type { Book } from "../types";
import { storage } from "../services/storage";
import BookForm from "../components/books/BookForm";
import type { BookFormData } from "../components/books/BookForm";

export default function Books() {
	const [books, setBooks] = useState<Book[]>(() => storage.getBooks());

	const [search, setSearch] = useState("");
	const [category, setCategory] = useState("All");
	const [showForm, setShowForm] = useState(false);
	const [editingBook, setEditingBook] = useState<Book | null>(null);

	useEffect(() => {
		storage.saveBooks(books);
	}, [books]);

	const categories = useMemo(
		() => ["All", ...new Set(books.map((book) => book.category))],
		[books],
	);

	const filteredBooks = useMemo(() => {
		return books.filter((book) => {
			const searchTerm = search.toLowerCase();

			const matchesSearch =
				book.title.toLowerCase().includes(searchTerm) ||
				book.author.toLowerCase().includes(searchTerm) ||
				book.isbn.toLowerCase().includes(searchTerm);

			const matchesCategory = category === "All" || book.category === category;

			return matchesSearch && matchesCategory;
		});
	}, [books, search, category]);

	function openAddForm() {
		setEditingBook(null);
		setShowForm(true);
	}

	function openEditForm(book: Book) {
		setEditingBook(book);
		setShowForm(true);
	}

	function handleSaveBook(data: BookFormData) {
		if (editingBook) {
			const borrowedCopies = editingBook.quantity - editingBook.availableCopies;

			setBooks((current) =>
				current.map((book) =>
					book.id === editingBook.id
						? {
								...book,
								...data,
								availableCopies: data.quantity - borrowedCopies,
							}
						: book,
				),
			);
		} else {
			const newBook: Book = {
				id: crypto.randomUUID(),
				...data,
				availableCopies: data.quantity,
				createdAt: new Date().toISOString(),
			};

			setBooks((current) => [...current, newBook]);
		}

		setShowForm(false);
		setEditingBook(null);
	}

	function handleDeleteBook(book: Book) {
		const borrowedCopies = book.quantity - book.availableCopies;

		if (borrowedCopies > 0) {
			alert("This book cannot be deleted while copies are still borrowed.");
			return;
		}

		const confirmed = window.confirm(
			`Are you sure you want to delete "${book.title}"?`,
		);

		if (!confirmed) return;

		setBooks((current) => current.filter((item) => item.id !== book.id));
	}

	return (
		<div className="space-y-6">
			<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<h3 className="text-lg font-semibold text-[#312C2E]">
						Book Collection
					</h3>
					<p className="mt-1 text-sm text-slate-500">
						Add, organize, and manage your library books.
					</p>
				</div>

				<button
					onClick={openAddForm}
					className="flex items-center justify-center gap-2 rounded-lg bg-[#312C2E] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#494144]"
				>
					<Plus size={18} />
					Add Book
				</button>
			</div>

			<div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row">
				<div className="relative flex-1">
					<Search
						size={18}
						className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
					/>

					<input
						type="text"
						value={search}
						onChange={(event) => setSearch(event.target.value)}
						placeholder="Search by title, author, or ISBN..."
						className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#A2D5C6]"
					/>
				</div>

				<select
					value={category}
					onChange={(event) => setCategory(event.target.value)}
					className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-600 outline-none focus:border-[#A2D5C6]"
				>
					{categories.map((item) => (
						<option
							key={item}
							value={item}
						>
							{item === "All" ? "All Categories" : item}
						</option>
					))}
				</select>
			</div>

			<div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
				<div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
					<div>
						<h4 className="font-semibold text-[#312C2E]">All Books</h4>
						<p className="mt-1 text-xs text-slate-400">
							{filteredBooks.length} of {books.length} books
						</p>
					</div>

					<BookOpen
						size={20}
						className="text-slate-400"
					/>
				</div>

				<div className="overflow-x-auto">
					<table className="w-full min-w-850px text-left text-sm">
						<thead className="bg-slate-50 text-xs uppercase text-slate-500">
							<tr>
								<th className="px-5 py-3 font-semibold">Book</th>
								<th className="px-5 py-3 font-semibold">ISBN</th>
								<th className="px-5 py-3 font-semibold">Category</th>
								<th className="px-5 py-3 font-semibold">Publisher</th>
								<th className="px-5 py-3 font-semibold">Copies</th>
								<th className="px-5 py-3 text-right font-semibold">Actions</th>
							</tr>
						</thead>

						<tbody className="divide-y divide-slate-100">
							{filteredBooks.map((book) => (
								<tr
									key={book.id}
									className="hover:bg-slate-50"
								>
									<td className="px-5 py-4">
										<p className="font-medium text-[#312C2E]">{book.title}</p>
										<p className="mt-1 text-xs text-slate-400">
											{book.author} · {book.publicationYear}
										</p>
									</td>

									<td className="px-5 py-4 text-slate-500">{book.isbn}</td>

									<td className="px-5 py-4">
										<span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600">
											{book.category}
										</span>
									</td>

									<td className="px-5 py-4 text-slate-500">{book.publisher}</td>

									<td className="px-5 py-4">
										<p className="font-medium text-[#312C2E]">
											{book.availableCopies} / {book.quantity}
										</p>
										<p className="mt-1 text-xs text-slate-400">
											Available / Total
										</p>
									</td>

									<td className="px-5 py-4">
										<div className="flex justify-end gap-2">
											<button
												onClick={() => openEditForm(book)}
												title="Edit book"
												className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-[#312C2E]"
											>
												<Pencil size={17} />
											</button>

											<button
												onClick={() => handleDeleteBook(book)}
												title="Delete book"
												className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"
											>
												<Trash2 size={17} />
											</button>
										</div>
									</td>
								</tr>
							))}

							{filteredBooks.length === 0 && (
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
											No books found
										</p>
										<p className="mt-1 text-sm text-slate-400">
											Try another search or add a new book.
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
									{editingBook ? "Edit Book" : "Add New Book"}
								</h3>
								<p className="mt-1 text-sm text-slate-500">
									Enter the book's information below.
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
							<BookForm
								initialData={editingBook ?? undefined}
								onSubmit={handleSaveBook}
								onCancel={() => setShowForm(false)}
							/>
						</div>
					</div>
				</div>
			)}
		</div>
	);
}
