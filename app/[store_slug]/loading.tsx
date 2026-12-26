export default function StoreLoading() {
  return (
    <div className="flex flex-col gap-6 md:gap-8 animate-pulse">
      <div className="bg-white border border-gray-100 rounded-[2.5rem] p-6 sm:p-10">
        <div className="flex flex-col sm:flex-row items-center gap-8">
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-[2rem] bg-gray-200 shrink-0" />
          <div className="flex-1 space-y-3 w-full">
            <div className="h-8 bg-gray-200 rounded-xl w-48 mx-auto sm:mx-0" />
            <div className="h-4 bg-gray-100 rounded-lg w-full max-w-md mx-auto sm:mx-0" />
            <div className="h-4 bg-gray-100 rounded-lg w-2/3 max-w-xs mx-auto sm:mx-0" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
        {[...Array(8)].map((_, idx) => (
          <div key={idx} className="bg-white border border-gray-100 rounded-3xl p-4 space-y-3">
            <div className="w-full aspect-[4/5] rounded-2xl bg-gray-200" />
            <div className="h-4 bg-gray-200 rounded w-3/4" />
            <div className="h-5 bg-gray-100 rounded w-1/2" />
          </div>
        ))}
      </div>
    </div>
  );
}
