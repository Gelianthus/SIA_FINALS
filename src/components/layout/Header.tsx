import { Search } from "lucide-react";

interface HeaderProps {
	title: string;
	description: string;
}

export default function Header({ title, description }: HeaderProps) {
	return (
		<header className="flex flex-col gap-4 border-b border-slate-200 bg-white px-8 py-5 sm:flex-row sm:items-center sm:justify-between">
			<div>
				<h2 className="text-2xl font-bold text-[#312C2E]">{title}</h2>
				<p className="mt-1 text-sm text-slate-500">{description}</p>
			</div>

			<div className="relative w-full sm:w-72">
				<Search
					size={18}
					className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
				/>
				<input
					type="text"
					placeholder="Search..."
					className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-[#A2D5C6] focus:ring-2 focus:ring-[#A2D5C6]/30"
				/>
			</div>
		</header>
	);
}
