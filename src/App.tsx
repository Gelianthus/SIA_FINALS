import { useState } from "react";

import Sidebar from "./components/layout/Sidebar";
import Header from "./components/layout/Header";
import Dashboard from "./pages/Dashboard";
import Books from "./pages/Books";
import Members from "./pages/Members";
import Borrowing from "./pages/Borrowing";
import Migration from "./pages/Migration";

type Page = "dashboard" | "books" | "members" | "borrowing" | "migration";

const pageInformation = {
	dashboard: {
		title: "Dashboard",
		description: "Overview of your library management system.",
	},
	books: {
		title: "Books",
		description: "Manage your library book collection.",
	},
	members: {
		title: "Members",
		description: "Manage registered library members.",
	},
	borrowing: {
		title: "Borrowing",
		description: "Track borrowed and returned books.",
	},
	migration: {
		title: "Data Migration",
		description: "Import and manage legacy library records.",
	},
};

function App() {
	const [activePage, setActivePage] = useState<Page>("dashboard");

	const currentPage = pageInformation[activePage];

	return (
		<div className="flex min-h-screen bg-slate-50">
			<Sidebar
				activePage={activePage}
				onNavigate={setActivePage}
			/>

			<main className="min-w-0 flex-1">
				<Header
					title={currentPage.title}
					description={currentPage.description}
				/>

				<div className="p-8">
					{activePage === "dashboard" && <Dashboard />}

					{activePage === "books" && <Books />}

					{activePage === "members" && <Members />}

					{activePage === "borrowing" && <Borrowing />}

					{activePage === "migration" && <Migration />}
				</div>
			</main>
		</div>
	);
}

export default App;
