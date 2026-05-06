import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="bg-muted text-muted-foreground mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                <span className="text-xl">⚽</span>
              </div>
              <span className="text-lg font-bold text-foreground">Futebol Ao Vivo</span>
            </div>
            <p className="text-sm">
              Acompanhe os melhores jogos de futebol ao vivo com estatísticas em tempo real.
            </p>
          </div>

          <div>
            <span className="font-semibold text-foreground block mb-4">Links Rápidos</span>
            <div className="flex flex-col gap-2 text-sm">
              <Link to="/" className="hover:text-foreground transition-colors duration-200">
                Home
              </Link>
              <Link to="/meus-jogos" className="hover:text-foreground transition-colors duration-200">
                Meus Jogos
              </Link>
              <Link to="/preferences" className="hover:text-foreground transition-colors duration-200">
                Preferências
              </Link>
            </div>
          </div>

          <div>
            <span className="font-semibold text-foreground block mb-4">Legal</span>
            <div className="flex flex-col gap-2 text-sm">
              <a href="#" className="hover:text-foreground transition-colors duration-200">
                Política de Privacidade
              </a>
              <a href="#" className="hover:text-foreground transition-colors duration-200">
                Termos de Serviço
              </a>
            </div>
          </div>
        </div>

        <div className="border-t border-border mt-8 pt-8 text-center text-sm">
          <p>&copy; 2026 Futebol Ao Vivo. Todos os direitos reservados.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;