import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('App crashed:', error, info);
  }

  handleReset = () => {
    try {
      localStorage.removeItem('topBinsSave');
      localStorage.removeItem('topBinsVarSave');
      localStorage.removeItem('topBinsScoutSave');
      localStorage.removeItem('topBinsScoutInProgress');
    } catch (e) {
      /* ignore */
    }
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="min-h-[100dvh] bg-[#050b07] text-gray-100 flex items-center justify-center p-4">
        <div className="max-w-sm w-full bg-[#0a180e] border-4 border-[#1e4a2b] rounded-2xl p-5 text-center space-y-3">
          <div className="text-3xl">🟥</div>
          <h1 className="text-sm font-black text-yellow-400 uppercase tracking-wider">Red card! Something broke.</h1>
          <p className="text-xs text-gray-300">Try reloading. If it keeps happening, reset your saved data.</p>
          <button
            onClick={() => window.location.reload()}
            className="w-full bg-green-500 hover:bg-green-400 text-black font-black py-2 rounded text-xs uppercase tracking-wider cursor-pointer"
          >
            Reload
          </button>
          <button
            onClick={this.handleReset}
            className="w-full bg-gray-800 hover:bg-gray-700 text-gray-300 font-bold py-2 rounded text-[10px] uppercase tracking-wider cursor-pointer"
          >
            Reset saved data and reload
          </button>
        </div>
      </div>
    );
  }
}