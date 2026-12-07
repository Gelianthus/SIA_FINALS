import { useState } from "react";
import type { Book, Member } from "../types";
import { storage } from "../services/storage";
import Papa from "papaparse";
import {
	Upload,
	FileSpreadsheet,
	CheckCircle2,
	AlertCircle,
} from "lucide-react";

type ImportType = "books" | "members";

interface ImportField {
	key: string;
	label: string;
	aliases: string[];
}

const BOOK_FIELDS: ImportField[] = [
	{ key: "title", label: "Book Title", aliases: ["title", "booktitle"] },
	{ key: "author", label: "Author", aliases: ["author", "bookauthor"] },
	{ key: "isbn", label: "ISBN", aliases: ["isbn", "isbn13", "isbn10"] },
	{
		key: "category",
		label: "Category",
		aliases: ["category", "topic", "subject"],
	},
	{ key: "publisher", label: "Publisher", aliases: ["publisher"] },
	{
		key: "publicationYear",
		label: "Publication Year",
		aliases: ["publicationyear", "pubyear", "year"],
	},
	{
		key: "quantity",
		label: "Quantity",
		aliases: ["quantity", "copies", "totalcopies"],
	},
];

const MEMBER_FIELDS: ImportField[] = [
	{
		key: "firstName",
		label: "First Name",
		aliases: ["firstname", "first", "fname"],
	},
	{
		key: "lastName",
		label: "Last Name",
		aliases: ["lastname", "last", "lname"],
	},
	{ key: "email", label: "Email", aliases: ["email", "emailaddress"] },
	{
		key: "phone",
		label: "Phone",
		aliases: ["phone", "telephone", "phonenumber"],
	},
	{ key: "address", label: "Address", aliases: ["address", "homeaddress"] },
];

type CSVRow = Record<string, string>;

function normalizeHeader(value: string): string {
	return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export default function Migration() {
	const [importType, setImportType] = useState<ImportType>("books");
	const [fileName, setFileName] = useState("");
	const [headers, setHeaders] = useState<string[]>([]);
	const [rows, setRows] = useState<CSVRow[]>([]);
	const [mapping, setMapping] = useState<Record<string, string>>({});
	const [error, setError] = useState("");
	const [success, setSuccess] = useState("");
	const [validatedBooks, setValidatedBooks] = useState<Book[]>([]);
	const [validatedMembers, setValidatedMembers] = useState<Member[]>([]);

	const [rowIssues, setRowIssues] = useState<
		{ rowNumber: number; reason: string }[]
	>([]);

	const [validationComplete, setValidationComplete] = useState(false);

	const fields = importType === "books" ? BOOK_FIELDS : MEMBER_FIELDS;

	function handleTypeChange(type: ImportType) {
		setImportType(type);
		setFileName("");
		setHeaders([]);
		setRows([]);
		setMapping({});
		setError("");
		setSuccess("");
	}

	function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
		const file = event.target.files?.[0];

		if (!file) return;

		setError("");
		setSuccess("");
		setFileName(file.name);
		setHeaders([]);
		setRows([]);
		setMapping({});

		if (!file.name.toLowerCase().endsWith(".csv")) {
			setError("Please upload a CSV file.");
			return;
		}

		Papa.parse<CSVRow>(file, {
			header: true,
			skipEmptyLines: "greedy",
			transformHeader: (header) => header.trim(),

			complete: (results) => {
				const csvHeaders = results.meta.fields ?? [];

				if (csvHeaders.length === 0) {
					setError("The CSV file does not contain any column headers.");
					return;
				}

				if (results.errors.length > 0) {
					setError(
						`The CSV file contains parsing issues: ${results.errors[0].message}`,
					);
					return;
				}

				const cleanRows = results.data.filter((row) =>
					Object.values(row).some((value) => String(value ?? "").trim() !== ""),
				);

				if (cleanRows.length === 0) {
					setError("The CSV file does not contain any records.");
					return;
				}

				setHeaders(csvHeaders);
				setRows(cleanRows);

				const automaticMapping: Record<string, string> = {};

				fields.forEach((field) => {
					const matchingHeader = csvHeaders.find((header) => {
						const normalizedHeader = normalizeHeader(header);

						return field.aliases.includes(normalizedHeader);
					});

					if (matchingHeader) {
						automaticMapping[field.key] = matchingHeader;
					}
				});

				setMapping(automaticMapping);
			},

			error: () => {
				setError("Unable to read the selected CSV file.");
			},
		});
	}

	function handleMappingChange(fieldKey: string, csvHeader: string) {
		setMapping((previous) => ({
			...previous,
			[fieldKey]: csvHeader,
		}));
	}

	const mappedFieldCount = fields.filter((field) => mapping[field.key]).length;

	function handleValidate() {
		setError("");
		setSuccess("");
		setValidatedBooks([]);
		setValidatedMembers([]);
		setRowIssues([]);
		setValidationComplete(false);

		const issues: { rowNumber: number; reason: string }[] = [];

		if (importType === "books") {
			const existingBooks = storage.getBooks();

			const existingISBNs = new Set(
				existingBooks
					.map((book) => book.isbn.trim().toLowerCase())
					.filter(Boolean),
			);

			const importedISBNs = new Set<string>();
			const validBooks: Book[] = [];

			rows.forEach((row, index) => {
				const rowNumber = index + 2;

				const title = (row[mapping.title] ?? "").trim();
				const author = (row[mapping.author] ?? "").trim();
				const isbn = (row[mapping.isbn] ?? "").trim();
				const category = (row[mapping.category] ?? "").trim();
				const publisher = (row[mapping.publisher] ?? "").trim();

				const publicationYearValue = (
					row[mapping.publicationYear] ?? ""
				).trim();

				const quantityValue = (row[mapping.quantity] ?? "").trim();

				const publicationYear = Number(publicationYearValue);
				const quantity = Number(quantityValue);

				const problems: string[] = [];

				if (!title) problems.push("Book title is required.");
				if (!author) problems.push("Author is required.");
				if (!category) problems.push("Category is required.");

				if (
					!publicationYearValue ||
					!Number.isInteger(publicationYear) ||
					publicationYear < 1
				) {
					problems.push("Invalid publication year.");
				}

				if (!quantityValue || !Number.isInteger(quantity) || quantity < 0) {
					problems.push("Quantity must be a non-negative whole number.");
				}

				const normalizedISBN = isbn.toLowerCase();

				if (normalizedISBN && existingISBNs.has(normalizedISBN)) {
					problems.push("This ISBN already exists in OpenBooks.");
				}

				if (normalizedISBN && importedISBNs.has(normalizedISBN)) {
					problems.push("Duplicate ISBN within the uploaded CSV.");
				}

				if (problems.length > 0) {
					issues.push({
						rowNumber,
						reason: problems.join(" "),
					});

					return;
				}

				if (normalizedISBN) {
					importedISBNs.add(normalizedISBN);
				}

				validBooks.push({
					id: crypto.randomUUID(),
					title,
					author,
					isbn,
					category,
					publisher,
					publicationYear,
					quantity,
					availableCopies: quantity,
					createdAt: new Date().toISOString(),
				});
			});

			setValidatedBooks(validBooks);
		} else {
			const existingMembers = storage.getMembers();

			const existingEmails = new Set(
				existingMembers.map((member) => member.email.trim().toLowerCase()),
			);

			const importedEmails = new Set<string>();
			const validMembers: Member[] = [];

			rows.forEach((row, index) => {
				const rowNumber = index + 2;

				const firstName = (row[mapping.firstName] ?? "").trim();
				const lastName = (row[mapping.lastName] ?? "").trim();
				const email = (row[mapping.email] ?? "").trim();
				const phone = (row[mapping.phone] ?? "").trim();
				const address = (row[mapping.address] ?? "").trim();

				const normalizedEmail = email.toLowerCase();

				const problems: string[] = [];

				if (!firstName) problems.push("First name is required.");
				if (!lastName) problems.push("Last name is required.");

				if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
					problems.push("A valid email address is required.");
				}

				if (normalizedEmail && existingEmails.has(normalizedEmail)) {
					problems.push("This email already exists in OpenBooks.");
				}

				if (normalizedEmail && importedEmails.has(normalizedEmail)) {
					problems.push("Duplicate email within the uploaded CSV.");
				}

				if (problems.length > 0) {
					issues.push({
						rowNumber,
						reason: problems.join(" "),
					});

					return;
				}

				importedEmails.add(normalizedEmail);

				validMembers.push({
					id: crypto.randomUUID(),
					firstName,
					lastName,
					email,
					phone,
					address,
					registeredAt: new Date().toISOString(),
				});
			});

			setValidatedMembers(validMembers);
		}

		setRowIssues(issues);
		setValidationComplete(true);
	}

	function handleImport() {
		if (!validationComplete) return;

		if (importType === "books") {
			const existingBooks = storage.getBooks();

			storage.saveBooks([...existingBooks, ...validatedBooks]);
		} else {
			const existingMembers = storage.getMembers();

			storage.saveMembers([...existingMembers, ...validatedMembers]);
		}

		const importedCount =
			importType === "books" ? validatedBooks.length : validatedMembers.length;

		setSuccess(`Successfully imported ${importedCount} ${importType} records.`);

		setRows([]);
		setHeaders([]);
		setMapping({});
		setFileName("");
		setValidatedBooks([]);
		setValidatedMembers([]);
		setRowIssues([]);
		setValidationComplete(false);
	}

	return (
		<div className="space-y-6">
			<section>
				<h3 className="text-lg font-semibold text-[#312C2E]">
					Legacy Data Migration
				</h3>

				<p className="mt-1 text-sm text-slate-500">
					Import existing library records from CSV files into OpenBooks.
				</p>
			</section>

			<section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
				<div className="flex items-center gap-3">
					<div className="rounded-lg bg-[#A2D5C6]/30 p-3 text-[#312C2E]">
						<FileSpreadsheet size={22} />
					</div>

					<div>
						<h3 className="font-semibold text-[#312C2E]">
							Import Configuration
						</h3>

						<p className="text-sm text-slate-500">
							Select the type of records you want to migrate.
						</p>
					</div>
				</div>

				<div className="mt-6">
					<label className="mb-2 block text-sm font-medium text-slate-700">
						Data Type
					</label>

					<select
						value={importType}
						onChange={(event) =>
							handleTypeChange(event.target.value as ImportType)
						}
						className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#A2D5C6] sm:w-64"
					>
						<option value="books">Books</option>
						<option value="members">Members</option>
					</select>
				</div>
			</section>

			<section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
				<h3 className="font-semibold text-[#312C2E]">Upload CSV File</h3>

				<p className="mt-1 text-sm text-slate-500">
					Choose a CSV file containing your legacy {importType} records.
				</p>

				<label className="mt-5 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 px-6 py-10 text-center transition hover:border-[#A2D5C6] hover:bg-[#A2D5C6]/5">
					<Upload
						size={30}
						className="text-slate-400"
					/>

					<span className="mt-3 text-sm font-medium text-[#312C2E]">
						Click to upload a CSV file
					</span>

					<span className="mt-1 text-xs text-slate-400">CSV files only</span>

					<input
						type="file"
						accept=".csv,text/csv"
						onChange={handleFileChange}
						className="hidden"
					/>
				</label>

				{fileName && (
					<div className="mt-4 flex items-center gap-2 text-sm text-slate-600">
						<FileSpreadsheet size={17} />
						{fileName}
					</div>
				)}

				{error && (
					<div className="mt-4 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
						<AlertCircle size={18} />
						{error}
					</div>
				)}

				{success && (
					<div className="mt-4 flex items-center gap-2 rounded-lg bg-green-50 p-3 text-sm text-green-700">
						<CheckCircle2 size={18} />
						{success}
					</div>
				)}
			</section>

			{headers.length > 0 && (
				<>
					<section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
						<div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
							<div>
								<h3 className="font-semibold text-[#312C2E]">Column Mapping</h3>

								<p className="mt-1 text-sm text-slate-500">
									Match the CSV columns with their corresponding OpenBooks
									fields.
								</p>
							</div>

							<span className="text-sm text-slate-500">
								{mappedFieldCount} of {fields.length} fields mapped
							</span>
						</div>

						<div className="mt-5 space-y-4">
							{fields.map((field) => (
								<div
									key={field.key}
									className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:items-center"
								>
									<label className="text-sm font-medium text-slate-700">
										{field.label}
									</label>

									<select
										value={mapping[field.key] ?? ""}
										onChange={(event) =>
											handleMappingChange(field.key, event.target.value)
										}
										className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#A2D5C6]"
									>
										<option value="">Select CSV column</option>

										{headers.map((header) => (
											<option
												key={header}
												value={header}
											>
												{header}
											</option>
										))}
									</select>
								</div>
							))}
						</div>
					</section>

					<section className="flex flex-wrap items-center gap-3">
						<button
							type="button"
							onClick={handleValidate}
							disabled={mappedFieldCount !== fields.length}
							className="rounded-lg bg-[#312C2E] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#494144] disabled:cursor-not-allowed disabled:opacity-40"
						>
							Validate Records
						</button>

						{validationComplete && (
							<button
								type="button"
								onClick={handleImport}
								disabled={
									importType === "books"
										? validatedBooks.length === 0
										: validatedMembers.length === 0
								}
								className="rounded-lg bg-[#A2D5C6] px-5 py-2.5 text-sm font-medium text-[#312C2E] transition hover:bg-[#8bc8b6] disabled:cursor-not-allowed disabled:opacity-40"
							>
								Import Valid Records
							</button>
						)}
					</section>

					<section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
						<div className="border-b border-slate-100 px-5 py-4">
							<h3 className="font-semibold text-[#312C2E]">Data Preview</h3>

							<p className="mt-1 text-sm text-slate-500">
								Showing the first {Math.min(rows.length, 5)} of {rows.length}{" "}
								records.
							</p>
						</div>

						<div className="overflow-x-auto">
							<table className="w-full text-left text-sm">
								<thead className="bg-slate-50 text-xs uppercase text-slate-500">
									<tr>
										{fields.map((field) => (
											<th
												key={field.key}
												className="px-5 py-3 font-medium"
											>
												{field.label}
											</th>
										))}
									</tr>
								</thead>

								<tbody className="divide-y divide-slate-100">
									{rows.slice(0, 5).map((row, index) => (
										<tr key={index}>
											{fields.map((field) => (
												<td
													key={field.key}
													className="px-5 py-3 text-slate-600"
												>
													{mapping[field.key]
														? row[mapping[field.key]] || "—"
														: "Not mapped"}
												</td>
											))}
										</tr>
									))}
								</tbody>
							</table>
						</div>
					</section>
					{validationComplete && (
						<section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
							<div>
								<h3 className="font-semibold text-[#312C2E]">
									Validation Results
								</h3>

								<p className="mt-1 text-sm text-slate-500">
									Review the records before importing them into OpenBooks.
								</p>
							</div>

							<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
								<div className="rounded-lg bg-green-50 p-4">
									<p className="text-sm text-green-700">Valid Records</p>
									<p className="mt-1 text-2xl font-bold text-green-800">
										{importType === "books"
											? validatedBooks.length
											: validatedMembers.length}
									</p>
								</div>

								<div className="rounded-lg bg-red-50 p-4">
									<p className="text-sm text-red-700">Invalid Records</p>
									<p className="mt-1 text-2xl font-bold text-red-800">
										{rowIssues.length}
									</p>
								</div>
							</div>

							{rowIssues.length > 0 && (
								<div>
									<h4 className="mb-3 text-sm font-semibold text-[#312C2E]">
										Records requiring attention
									</h4>

									<div className="space-y-2">
										{rowIssues.map((issue) => (
											<div
												key={issue.rowNumber}
												className="rounded-lg bg-red-50 p-3 text-sm"
											>
												<p className="font-medium text-red-800">
													CSV Row {issue.rowNumber}
												</p>

												<p className="mt-1 text-red-700">{issue.reason}</p>
											</div>
										))}
									</div>
								</div>
							)}

							{rowIssues.length === 0 && (
								<p className="text-sm text-green-700">
									All records passed validation.
								</p>
							)}
						</section>
					)}
				</>
			)}
		</div>
	);
}
