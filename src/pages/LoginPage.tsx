import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { SeoHead } from '../components/SeoHead';

export const LoginPage: React.FC = () => {
  const { user, isAdmin, authReady, signInWithGoogle } = useStore();
  const navigate = useNavigate();
  const [errorMsg, setErrorMsg] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    if (authReady && user) {
      navigate(isAdmin ? '/admin' : '/account', { replace: true });
    }
  }, [authReady, user, isAdmin, navigate]);

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Sign-in could not be completed.');
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-6 py-20 lg:py-28">
      <SeoHead
        title="Sign In | CELESTA BD"
        description="Sign in to your CELESTA BD client account."
        path="/login"
        noIndex
      />

      <div className="bg-white border border-[#E9E1D5] p-8 sm:p-10 text-center space-y-6">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-[#5E5B55] mb-2">
            CELESTA Client Access
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#191919]">Welcome Back</h1>
          <p className="text-sm text-[#5E5B55] mt-3 leading-relaxed">
            Sign in with your Google account to save your shopping bag, curate your wishlist, and
            track your orders across devices.
          </p>
        </div>

        {errorMsg ? (
          <p className="text-xs text-[#8B3A3A] bg-[#FDF2F2] border border-[#8B3A3A]/40 p-3">
            {errorMsg}
          </p>
        ) : null}

        <button
          type="button"
          disabled={signingIn}
          onClick={handleGoogleSignIn}
          className="w-full py-3.5 bg-[#191919] text-white text-xs tracking-[0.16em] uppercase hover:bg-[#333333] transition-colors disabled:opacity-50"
        >
          {signingIn ? 'Connecting...' : 'Continue with Google'}
        </button>

        <p className="text-xs text-[#5E5B55]">
          Guest checkout with Cash on Delivery is always available without creating an account.
        </p>
      </div>
    </div>
  );
};
