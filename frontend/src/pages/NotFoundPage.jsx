const NotFoundPage = () => {
	return (
		<div className='flex min-h-[calc(100vh-8rem)] flex-col items-center justify-center px-4 py-8 text-center'>
			<img src='/not-found.svg' alt='People working to fix a server issue' className='mb-6 size-64 max-w-full' />
			<h1 className='text-2xl font-semibold text-neutral'>This page doesn&apos;t exist</h1>
			<p className='mt-3 max-w-md text-info'>Please check your URL or return to LinkedIn home.</p>
		</div>
	);
};

export default NotFoundPage;
