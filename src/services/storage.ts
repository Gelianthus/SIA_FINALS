import type { Book, Member, BorrowingRecord } from "../types";

const STORAGE_KEYS = {
	books: "openbooks_books",
	members: "openbooks_members",
	borrowings: "openbooks_borrowings",
};

function getData<T>(key: string): T[] {
	const data = localStorage.getItem(key);

	if (!data) {
		return [];
	}

	try {
		return JSON.parse(data) as T[];
	} catch {
		return [];
	}
}

function saveData<T>(key: string, data: T[]): void {
	localStorage.setItem(key, JSON.stringify(data));

	window.dispatchEvent(new Event("openbooks-data-updated"));
}

export const storage = {
	getBooks: () => getData<Book>(STORAGE_KEYS.books),
	saveBooks: (books: Book[]) => saveData(STORAGE_KEYS.books, books),

	getMembers: () => getData<Member>(STORAGE_KEYS.members),
	saveMembers: (members: Member[]) => saveData(STORAGE_KEYS.members, members),

	getBorrowings: () => getData<BorrowingRecord>(STORAGE_KEYS.borrowings),

	saveBorrowings: (records: BorrowingRecord[]) =>
		saveData(STORAGE_KEYS.borrowings, records),
};
