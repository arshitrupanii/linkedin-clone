import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { axiosInstance } from "../../lib/axios";
import toast from "react-hot-toast";
import { Eye, EyeOff, Loader } from "lucide-react";

const LoginForm = () => {
	const [username, setUsername] = useState("");
	const [password, setPassword] = useState("");
	const [showPassword, setShowPassword] = useState(false);
	const queryClient = useQueryClient();

	const { mutate: loginMutation, isLoading } = useMutation({
		mutationFn: (userData) => axiosInstance.post("/auth/login", userData),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["authUser"] });
			toast.success("Login success!")
		},
		onError: (err) => {
			toast.error(err.response.data.message || "Something went wrong");
		},
	});

	const handleSubmit = (e) => {
		e.preventDefault();
		loginMutation({ username, password });
	};

	return (
		<form onSubmit={handleSubmit} className='space-y-4 w-full max-w-md'>
			<input
				type='text'
				placeholder='Username'
				value={username}
				onChange={(e) => setUsername(e.target.value)}
				className='input input-bordered w-full'
				required
			/>
			<div className='relative w-full'>
				<input
					type={showPassword ? "text" : "password"}
					placeholder='Password'
					value={password}
					onChange={(e) => setPassword(e.target.value)}
					className='input input-bordered w-full pr-12'
					required
				/>
				<button
					type='button'
					onClick={() => setShowPassword((isVisible) => !isVisible)}
					className='btn btn-ghost btn-sm btn-circle absolute right-2 top-1/2 -translate-y-1/2'
					aria-label={showPassword ? "Hide password" : "Show password"}
					aria-pressed={showPassword}
				>
					{showPassword ? <EyeOff className='size-5' /> : <Eye className='size-5' />}
				</button>
			</div>

			<button type='submit' className='btn btn-primary w-full'>
				{isLoading ? <Loader className='size-5 animate-spin' /> : "Login"}
			</button>
		</form>
	);
};
export default LoginForm;
