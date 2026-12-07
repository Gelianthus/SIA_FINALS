import { useState } from "react";
import type { FormEvent } from "react";
import type { Book } from "../../types";

export type BookFormData = Omit<Book, "id" | "createdAt" | "availableCopies">;

interface BookFormProps {
	initialData?: Book;
	onSubmit: (data: BookFormData) => void;
	onCancel: () => void;
}

export default function BookForm({
	initialData,
	onSubmit,
	onCancel,
}: BookFormProps) {
	const [formData, setFormData] = useState<BookFormData>({
		title: initialData?.title ?? "",
		author: initialData?.author ?? "",
		isbn: initialData?.isbn ?? "",
		category: initialData?.category ?? "",
		publisher: initialData?.publisher ?? "",
		publicationYear: initialData?.publicationYear ?? new Date().getFullYear(),
		quantity: initialData?.quantity ?? 1,
	});

	const [error, setError] = useState("");

	function handleChange(field: keyof BookFormData, value: string) {
		setFormData((current) => ({
			...current,
			[field]:
				field === "publicationYear" || field === "quantity"
					? Number(value)
					: value,
		}));
	}

	function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();

		if (formData.quantity < 0) {
			setError("Quantity cannot be negative.");
			return;
		}

		if (formData.publicationYear < 1) {
			setError("Please enter a valid publication year.");
			return;
		}

		if (
			initialData &&
			formData.quantity < initialData.quantity - initialData.availableCopies
		) {
			setError(
				"Quantity cannot be lower than the number of books currently borrowed.",
			);
			return;
		}

		setError("");
		onSubmit(formData);
	}

	const fields = [
		{ label: "Book Title", name: "title", type: "text" },
		{ label: "Author", name: "author", type: "text" },
		{ label: "ISBN", name: "isbn", type: "text" },
		{ label: "Publisher", name: "publisher", type: "text" },
		{
			label: "Publication Year",
			name: "publicationYear",
			type: "number",
		},
		{ label: "Total Copies", name: "quantity", type: "number" },
	] as const;

	return (
		<form
			onSubmit={handleSubmit}
			className="space-y-5"
		>
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
				{fields.map((field) => (
					<div key={field.name}>
						<label className="mb-1.5 block text-sm font-medium text-slate-700">
							{field.label}
						</label>

						<input
							required
							type={field.type}
							min={
								field.name === "quantity"
									? 0
									: field.name === "publicationYear"
										? 1
										: undefined
							}
							value={formData[field.name]}
							onChange={(event) => handleChange(field.name, event.target.value)}
							className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#A2D5C6] focus:ring-2 focus:ring-[#A2D5C6]/30"
						/>
					</div>
				))}

				<div className="sm:col-span-2">
					<label className="mb-1.5 block text-sm font-medium text-slate-700">
						Category
					</label>

					<select
						required
						value={formData.category}
						onChange={(event) => handleChange("category", event.target.value)}
						className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#A2D5C6] focus:ring-2 focus:ring-[#A2D5C6]/30"
					>
						<option value="">Select a category</option>
						<option value="Fiction">Fiction</option>
						<option value="Non-Fiction">Non-Fiction</option>
						<option value="Science">Science</option>
						<option value="Technology">Technology</option>
						<option value="History">History</option>
						<option value="Education">Education</option>
						<option value="Biography">Biography</option>
						<option value="Other">Other</option>
					</select>
				</div>
			</div>

			{error && (
				<p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>
			)}

			<div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
				<button
					type="button"
					onClick={onCancel}
					className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
				>
					Cancel
				</button>

				<button
					type="submit"
					className="rounded-lg bg-[#312C2E] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#494144]"
				>
					{initialData ? "Save Changes" : "Add Book"}
				</button>
			</div>
		</form>
	);
}
