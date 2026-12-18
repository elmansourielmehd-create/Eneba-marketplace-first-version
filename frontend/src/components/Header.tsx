import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../CartContext";
import { useAuth } from "../AuthContext";

export default function Header() {
  const [text, setText] = useState("");
  const navigate = useNavigate();
  const { count } = useCart();
  const { user, logout } = useAuth();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    navigate(`/store?q=${encodeURIComponent(text.trim())}`);
  }

  return (
    <header className="header">
      <Link to="/" className="logo">
         <span className="logo-icon" />
         eneba
      </Link>
      <form className="search" onSubmit={submit}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Search games, gift cards..."
        />
        <button type="submit">Search</button>
      </form>
      <nav className="nav">
        <Link to="/store">Store</Link>
        <Link to="/cart">Cart ({count})</Link>
        {user ? (
          <>
            <span>Hi, {user.name}</span>
            <Link to="/orders">Orders</Link>
            <a href="#" onClick={(e) => { e.preventDefault(); logout(); navigate("/store"); }}>Log out</a>
          </>
        ) : (
          <>
            <Link to="/login">Log in</Link>
            <Link to="/register">Sign up</Link>
          </>
        )}
      </nav>
    </header>
  );
}