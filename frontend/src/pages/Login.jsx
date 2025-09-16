import React, {useState} from 'react';
import { signInWithEmailAndPassword, signInWithPopup, RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { useNavigate } from 'react-router-dom';

export default function Login(){
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [phone,setPhone]=useState('');
  const navigate = useNavigate();

  const loginEmail = async (e)=>{ e.preventDefault(); try{ await signInWithEmailAndPassword(auth,email,password); navigate('/'); }catch(err){ alert(err.message); } };

  const loginGoogle = async ()=>{ try{ await signInWithPopup(auth, googleProvider); navigate('/'); }catch(err){ alert(err.message); } };

  const setupRecaptcha=()=>{ if(!window.recaptchaVerifier){ window.recaptchaVerifier = new RecaptchaVerifier('recaptcha-container',{size:'invisible'}, auth); } };

  const loginPhone = async ()=>{ try{ setupRecaptcha(); const confirmation = await signInWithPhoneNumber(auth, phone, window.recaptchaVerifier); const code = prompt('Enter OTP'); await confirmation.confirm(code); navigate('/'); }catch(err){ alert(err.message); } };

  return (
    <div className="container">
      <h2>Login</h2>
      <form onSubmit={loginEmail}>
        <input placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} />
        <input placeholder="Password" type="password" value={password} onChange={e=>setPassword(e.target.value)} />
        <button>Login</button>
      </form>
      <button onClick={loginGoogle}>Sign in with Google</button>
      <div style={{marginTop:12}}>
        <input placeholder="+233501234567" value={phone} onChange={e=>setPhone(e.target.value)} />
        <button onClick={loginPhone}>Login with Phone (OTP)</button>
      </div>
      <div id="recaptcha-container"></div>
    </div>
  )
}
