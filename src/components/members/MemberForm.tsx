import { useState } from "react";
import type { FormEvent } from "react";
import type { Member } from "../../types";

export type MemberFormData = Omit<Member, "id" | "registeredAt">;

interface MemberFormProps {
	initialData?: Member;
	onSubmit: (data: MemberFormData) => void;
	onCancel: () => void;
}

export default function MemberForm({
	initialData,
	onSubmit,
	onCancel,
}: MemberFormProps) {
	const [formData, setFormData] = useState<MemberFormData>({
		firstName: initialData?.firstName ?? "",
		lastName: initialData?.lastName ?? "",
		email: initialData?.email ?? "",
		phone: initialData?.phone ?? "",
		address: initialData?.address ?? "",
	});

	function handleChange(field: keyof MemberFormData, value: string) {
		setFormData((current) => ({
			...current,
			[field]: value,
		}));
	}

	function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		onSubmit(formData);
	}

	const fields = [
		{ label: "First Name", name: "firstName", type: "text" },
		{ label: "Last Name", name: "lastName", type: "text" },
		{ label: "Email Address", name: "email", type: "email" },
		{ label: "Phone Number", name: "phone", type: "tel" },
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
							value={formData[field.name]}
							onChange={(event) => handleChange(field.name, event.target.value)}
							className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#A2D5C6] focus:ring-2 focus:ring-[#A2D5C6]/30"
						/>
					</div>
				))}

				<div className="sm:col-span-2">
					<label className="mb-1.5 block text-sm font-medium text-slate-700">
						Address
					</label>

					<textarea
						required
						rows={3}
						value={formData.address}
						onChange={(event) => handleChange("address", event.target.value)}
						className="w-full resize-none rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#A2D5C6] focus:ring-2 focus:ring-[#A2D5C6]/30"
					/>
				</div>
			</div>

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
					{initialData ? "Save Changes" : "Register Member"}
				</button>
			</div>
		</form>
	);
}
