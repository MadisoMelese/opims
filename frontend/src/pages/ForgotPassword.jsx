import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { StaffForgotPassword } from './visitor/VisitorPortal';

const ForgotPasswordPage = () => (
  <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
    <div className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-md space-y-5">
      <div className="text-center">
        <ShieldCheck size={32} className="text-blue-600 mx-auto mb-2" />
        <h1 className="text-xl font-bold text-gray-800">OPIMS</h1>
        <p className="text-sm text-gray-500 mt-1">Staff Password Reset</p>
      </div>
      <StaffForgotPassword onBack={null} />
      <div className="text-center">
        <Link to="/login" className="text-xs text-blue-600 hover:underline">← Back to login</Link>
      </div>
    </div>
  </div>
);

export default ForgotPasswordPage;
