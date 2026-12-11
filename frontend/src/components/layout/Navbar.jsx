import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { axiosInstance } from "../../lib/axios";
import { Link } from "react-router-dom";
import { Bell, Home, LogOut, Moon, Sun, User, Users } from "lucide-react";

const Navbar = ({ theme, onToggleTheme }) => {
	const { data: authUser } = useQuery({ queryKey: ["authUser"] });
	const queryClient = useQueryClient();

	const { data: notifications } = useQuery({
		queryKey: ["notifications"],
		queryFn: async () => axiosInstance.get("/notifications"),
		enabled: !!authUser,
	});

	const { data: connectionRequests } = useQuery({
		queryKey: ["connectionRequests"],
		queryFn: async () => axiosInstance.get("/connections/requests"),
		enabled: !!authUser,
	});

	const { mutate: logout } = useMutation({
		mutationFn: () => axiosInstance.post("/auth/logout"),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["authUser"] });
		},
	});

	const unreadNotificationCount = notifications?.data.filter((notif) => !notif.read).length;
	const unreadConnectionRequestsCount = connectionRequests?.data?.length;

	return (
		<nav className='bg-secondary shadow-md sticky top-0 z-10'>
			<div className='max-w-7xl mx-auto px-2 sm:px-4'>
				<div className='flex justify-between items-center h-14 sm:h-auto sm:py-2 lg:py-3'>
					<div className='flex items-center space-x-4 shrink-0'>
						<Link to='/'>
							<img className='h-8 rounded' src='/small-logo.png' alt='LinkedIn' />
						</Link>
					</div>
					<div className='flex min-w-0 flex-1 items-center justify-end gap-0 sm:gap-1 lg:gap-3'>
						<button
							type='button'
							className='btn btn-ghost btn-circle btn-sm w-10 h-11 min-h-11'
							onClick={onToggleTheme}
							aria-label={`Switch to ${theme === "linkedin-dark" ? "light" : "dark"} mode`}
							title={`Switch to ${theme === "linkedin-dark" ? "light" : "dark"} mode`}
						>
							{theme === "linkedin-dark" ? <Sun size={20} /> : <Moon size={20} />}
						</button>
						{authUser ? (
							<>
								<Link
									to={"/"}
									className='text-neutral flex h-11 min-w-10 flex-col items-center justify-center px-1 lg:px-3'
									aria-label='Home'
									title='Home'
								>
									<Home size={20} />
									<span className='hidden text-xs lg:block'>Home</span>
								</Link>
								<Link
									to='/network'
									className='text-neutral relative flex h-11 min-w-10 flex-col items-center justify-center px-1 lg:px-3'
									aria-label='My Network'
									title='My Network'
								>
									<Users size={20} />
									<span className='hidden text-xs lg:block'>My Network</span>
									{unreadConnectionRequestsCount > 0 && (
										<span
											className='absolute top-0 right-0 bg-blue-500 text-white text-[10px]
										rounded-full size-4 flex items-center justify-center'
										>
											{unreadConnectionRequestsCount}
										</span>
									)}
								</Link>
								<Link
									to='/notifications'
									className='text-neutral relative flex h-11 min-w-10 flex-col items-center justify-center px-1 lg:px-3'
									aria-label='Notifications'
									title='Notifications'
								>
									<Bell size={20} />
									<span className='hidden text-xs lg:block'>Notifications</span>
									{unreadNotificationCount > 0 && (
										<span
											className='absolute top-0 right-0 bg-blue-500 text-white text-[10px]
										rounded-full size-4 flex items-center justify-center'
										>
											{unreadNotificationCount}
										</span>
									)}
								</Link>
								<Link
									to={`/profile/${authUser.username}`}
									className='text-neutral flex h-11 min-w-10 flex-col items-center justify-center px-1 lg:px-3'
									aria-label='My profile'
									title='My profile'
								>
									<User size={20} />
									<span className='hidden text-xs lg:block'>Me</span>
								</Link>
								<button
									type='button'
									className='btn btn-ghost btn-sm h-11 min-h-11 w-10 px-0 text-info lg:w-auto lg:px-3'
									onClick={() => logout()}
									aria-label='Logout'
									title='Logout'
								>
									<LogOut size={20} />
									<span className='hidden lg:inline'>Logout</span>
								</button>
							</>
						) : (
							<>
								<Link to='/login' className='btn btn-ghost'>
									Sign In
								</Link>
								<Link to='/signup' className='btn btn-primary'>
									Join now
								</Link>
							</>
						)}
					</div>
				</div>
			</div>
		</nav>
	);
};
export default Navbar;
