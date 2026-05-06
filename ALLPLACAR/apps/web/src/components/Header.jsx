import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { Button } from '@/components/ui/button';
import { LogOut, User } from 'lucide-react';

const Header = () => {
  const { currentUser, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <header className="bg-primary text-primary-foreground shadow-lg sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-10 h-10 bg-secondary rounded-full flex items-center justify-center">
              <span className="text-2xl">⚽</span>
            </div>
            <span className="text-xl font-bold">Futebol Ao Vivo</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6">
            <Link
              to="/"
              className={`font-medium transition-all duration-200 ${
                isActive('/') ? 'text-secondary' : 'hover:text-secondary/80'
              }`}
            >
              Home
            </Link>
            {currentUser && (
              <>
                <Link
                  to="/meus-jogos"
                  className={`font-medium transition-all duration-200 ${
                    isActive('/meus-jogos') ? 'text-secondary' : 'hover:text-secondary/80'
                  }`}
                >
                  Meus Jogos
                </Link>
                <Link
                  to="/preferences"
                  className={`font-medium transition-all duration-200 ${
                    isActive('/preferences') ? 'text-secondary' : 'hover:text-secondary/80'
                  }`}
                >
                  Preferências
                </Link>
              </>
            )}
          </nav>

          <div className="flex items-center gap-3">
            {!currentUser ? (
              <>
                <Button
                  variant="ghost"
                  className="text-primary-foreground hover:bg-primary-foreground/10"
                  onClick={() => navigate('/login')}
                >
                  Login
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => navigate('/register')}
                >
                  Registrar
                </Button>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2 text-sm">
                  <User className="w-4 h-4" />
                  <span className="hidden sm:inline">{currentUser.name || currentUser.email}</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-primary-foreground hover:bg-primary-foreground/10"
                  onClick={handleLogout}
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Sair
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;