import {
	LayoutDashboard,
	BookOpen,
	Users,
	ArrowLeftRight,
	Library,
	Database,
} from "lucide-react";

type Page = "dashboard" | "books" | "members" | "borrowing" | "migration";

interface SidebarProps {
	activePage: Page;
	onNavigate: (page: Page) => void;
}

const navigation = [
	{
		label: "Dashboard",
		value: "dashboard",
		icon: LayoutDashboard,
	},
	{
		label: "Books",
		value: "books",
		icon: BookOpen,
	},
	{
		label: "Members",
		value: "members",
		icon: Users,
	},
	{
		label: "Borrowing",
		value: "borrowing",
		icon: ArrowLeftRight,
	},
	{
		label: "Data Migration",
		value: "migration",
		icon: Database,
	},
] as const;

export default function Sidebar({ activePage, onNavigate }: SidebarProps) {
	return (
		<aside className="flex min-h-screen w-64 flex-col bg-[#312C2E] text-white">
			<div className="flex h-20 items-center gap-3 border-b border-white/10 px-6">
				<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#A2D5C6] text-[#312C2E]">
					<Library size={22} />
				</div>

				<div>
					<h1 className="text-lg font-bold tracking-wide">OpenBooks</h1>
					<p className="text-xs text-white/50">Library Management</p>
				</div>
			</div>

			<nav className="flex-1 space-y-2 px-4 py-6">
				<p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-white/40">
					Main Menu
				</p>

				{navigation.map((item) => {
					const Icon = item.icon;
					const isActive = activePage === item.value;

					return (
						<button
							key={item.value}
							onClick={() => onNavigate(item.value)}
							className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition ${
								isActive
									? "bg-[#A2D5C6] text-[#312C2E]"
									: "text-white/70 hover:bg-white/10 hover:text-white"
							}`}
						>
							<Icon size={19} />
							{item.label}
						</button>
					);
				})}
			</nav>

			<div className="border-t border-white/10 px-6 py-5">
				<p className="text-xs text-white/40">OpenBooks Library System</p>
			</div>
		</aside>
	);
}
