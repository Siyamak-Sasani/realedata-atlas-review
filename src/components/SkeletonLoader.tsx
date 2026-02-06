// Reusable skeleton loader components for smooth loading states

export function CardSkeleton() {
  return (
    <div className="bg-white rounded-lg shadow p-6 animate-pulse">
      <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
      <div className="h-8 bg-gray-300 rounded w-1/2"></div>
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <table className="min-w-full">
        <thead className="bg-gray-50">
          <tr>
            {[1, 2, 3, 4].map(i => (
              <th key={i} className="px-6 py-3">
                <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {Array.from({ length: rows }).map((_, i) => (
            <tr key={i}>
              {[1, 2, 3, 4].map(j => (
                <td key={j} className="px-6 py-4">
                  <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ChartSkeleton() {
  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="h-6 bg-gray-200 rounded w-1/3 mb-4 animate-pulse"></div>
      <div className="h-64 bg-gray-100 rounded animate-pulse flex items-end justify-around p-4 gap-2">
        {[60, 80, 45, 90, 70].map((height, i) => (
          <div 
            key={i} 
            className="bg-gray-300 rounded-t w-full" 
            style={{ height: `${height}%` }}
          ></div>
        ))}
      </div>
    </div>
  );
}

export function StatCardSkeleton() {
  return (
    <div className="bg-white rounded-lg shadow p-6 animate-pulse">
      <div className="flex items-center justify-between">
        <div>
          <div className="h-4 bg-gray-200 rounded w-24 mb-2"></div>
          <div className="h-8 bg-gray-300 rounded w-32"></div>
        </div>
        <div className="w-12 h-12 bg-gray-200 rounded-full"></div>
      </div>
    </div>
  );
}

export function BusinessOverviewSkeleton() {
  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="mb-8 flex justify-between items-center animate-pulse">
        <div>
          <div className="h-9 bg-gray-300 rounded w-64 mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-96"></div>
        </div>
        <div className="flex gap-3">
          <div className="h-10 bg-gray-200 rounded-lg w-28"></div>
          <div className="h-10 bg-gray-300 rounded-lg w-32"></div>
        </div>
      </div>

      {/* View Toggle */}
      <div className="mb-6 animate-pulse">
        <div className="bg-white p-1 rounded-lg border border-gray-200 w-fit flex gap-2">
          <div className="h-10 bg-gray-300 rounded-md w-28"></div>
          <div className="h-10 bg-gray-200 rounded-md w-28"></div>
          <div className="h-10 bg-gray-200 rounded-md w-28"></div>
        </div>
      </div>

      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 animate-pulse">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-gray-200 rounded-lg w-12 h-12"></div>
              {i <= 2 && <div className="w-5 h-5 bg-gray-200 rounded"></div>}
            </div>
            <div className="h-4 bg-gray-200 rounded w-28 mb-3"></div>
            <div className="h-8 bg-gray-300 rounded w-32 mb-2"></div>
            <div className="h-3 bg-gray-200 rounded w-24"></div>
          </div>
        ))}
      </div>

      {/* Data Tables Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Inventory Breakdown Skeleton */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 animate-pulse">
          <div className="h-6 bg-gray-300 rounded w-56 mb-4"></div>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="h-4 bg-gray-200 rounded w-16"></div>
                <div className="flex items-center gap-3">
                  <div className="w-48 bg-gray-200 rounded-full h-2.5"></div>
                  <div className="h-5 bg-gray-300 rounded w-16"></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Developers Skeleton */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 animate-pulse">
          <div className="h-6 bg-gray-300 rounded w-44 mb-4"></div>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
                  <div className="h-4 bg-gray-200 rounded w-32"></div>
                </div>
                <div className="h-5 bg-gray-300 rounded w-12"></div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Price Range Skeleton */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 animate-pulse">
        <div className="h-6 bg-gray-300 rounded w-52 mb-4"></div>
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <div className="h-4 bg-gray-200 rounded w-24 mb-2"></div>
            <div className="h-8 bg-gray-300 rounded w-32"></div>
          </div>
          <div className="flex-1 text-center">
            <div className="h-4 bg-gray-200 rounded w-24 mx-auto mb-2"></div>
            <div className="h-8 bg-gray-300 rounded w-32 mx-auto"></div>
          </div>
          <div className="flex-1 flex flex-col items-end">
            <div className="h-4 bg-gray-200 rounded w-24 mb-2"></div>
            <div className="h-8 bg-gray-300 rounded w-32"></div>
          </div>
        </div>
      </div>
    </div>
  );
}
