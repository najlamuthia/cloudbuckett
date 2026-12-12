import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Terjadi kesalahan pada aplikasi.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6EDE3] text-[#3D342F] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#FDF8F2] border border-[#EDE1D4] rounded-3xl p-6 shadow-lg space-y-4 text-center">
            <h1 className="text-lg font-extrabold text-[#9E4731]">Terjadi Kendala Koneksi Firebase</h1>
            <p className="text-xs font-semibold text-[#7D6E66] break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-full bg-[#E07A5F] hover:bg-[#D1664A] text-white text-xs font-extrabold cursor-pointer"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
