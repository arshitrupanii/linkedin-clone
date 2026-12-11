export default function PostAction({ icon, text, onClick, disabled = false }) {
	return (
		<button className='flex items-center' onClick={onClick} disabled={disabled}>
			<span className='mr-1'>{icon}</span>
			<span className='hidden sm:inline'>{text}</span>
		</button>
	);
}
