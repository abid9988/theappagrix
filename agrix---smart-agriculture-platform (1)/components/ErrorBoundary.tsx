
import React, { ErrorInfo, ReactNode } from 'react';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: any;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null
    };
  }

  static getDerivedStateFromError(error: any): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: any, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-gray-50 dark:bg-gray-900 text-center font-sans">
          <div className="max-w-md w-full bg-white dark:bg-gray-800 p-8 rounded-3xl shadow-xl">
            <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
                <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Something went wrong</h1>
            <p className="text-gray-500 dark:text-gray-400 mb-6">We encountered an unexpected error. Please try refreshing the app.</p>
            
            <div className="bg-gray-100 dark:bg-gray-950 p-4 rounded-xl text-left mb-6 overflow-auto max-h-32">
                <p className="text-xs font-mono text-red-600 dark:text-red-400 break-words">
                    {this.state.error?.toString() || 'Unknown Error'}
                </p>
            </div>

            <button 
                onClick={() => {
                    localStorage.clear(); 
                    window.location.reload();
                }} 
                className="w-full py-3 bg-agrix-green text-white rounded-xl font-bold hover:bg-emerald-600 transition-colors shadow-lg shadow-emerald-500/30"
            >
                Clear Data & Refresh
            </button>
          </div>
        </div>
      );
    }

    return this.props.children; 
  }
}
