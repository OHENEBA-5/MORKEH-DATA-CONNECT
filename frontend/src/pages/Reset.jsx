import React, {useState} from 'react';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../firebase';
import { useNavigate } from 'react-router-dom';

export default function Reset(){
  const [email,setEmail]=useState(''); const navigate = useNavigate();
  const reset = async (e)=>{ e.preventDefault(); try{ await sendPasswordResetEmail(auth,email); alert('Check your email'); navigate('/login'); }catch(err){ alert(err.message); } };
  return (
    <div className='container'>
      <h2>Reset password</h2>
      <form onSubmit={reset}>
        <input placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} />
        <button>Send Reset Email</button>
      </form>
    </div>
  )
}
