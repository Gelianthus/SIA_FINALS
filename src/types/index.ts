export interface Book {
	id: string;
	title: string;
	author: string;
	isbn: string;
	category: string;
	publisher: string;
	publicationYear: number;
	quantity: number;
	availableCopies: number;
	createdAt: string;
}

export interface Member {
	id: string;
	firstName: string;
	lastName: string;
	email: string;
	phone: string;
	address: string;
	registeredAt: string;
}

export type BorrowingStatus = "borrowed" | "returned" | "overdue";

export interface BorrowingRecord {
	id: string;
	bookId: string;
	memberId: string;
	borrowedAt: string;
	dueDate: string;
	returnedAt: string | null;
	status: BorrowingStatus;
}
