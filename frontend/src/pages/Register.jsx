import React, {useState} from 'react';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { useNavigate } from 'react-router-dom';

export default function Register(){
  const [email,setEmail]=useState(''); const [password,setPassword]=useState(''); const [phone,setPhone]=useState('');
  const navigate = useNavigate();
  const register = async (e)=>{ e.preventDefault(); try{ const u = await createUserWithEmailAndPassword(auth,email,password); await setDoc(doc(db,'users',u.user.uid), { email, phone, createdAt: new Date() }); navigate('/'); }catch(err){ alert(err.message); } };
  return (
    <div className="container">
      <h2>Register</h2>
      <form onSubmit={register}>
        <input placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} />
        <input placeholder="Phone" value={phone} onChange={e=>setPhone(e.target.value)} />
        <input placeholder="Password" type="password" value={password} onChange={e=>setPassword(e.target.value)} />
        <button>Register</button>
      </form>
    </div>
  )
}
