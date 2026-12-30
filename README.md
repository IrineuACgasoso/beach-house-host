# 🏠 Casa 210 | Plataforma de Reservas e Hospedagem

Um sistema web completo (Full-stack) desenvolvido para gerenciar as reservas de uma casa de praia em Maragogi. A aplicação oferece uma interface fluida para os hóspedes explorarem o imóvel, consultarem a disponibilidade em tempo real e solicitarem reservas que são sincronizadas automaticamente com o Google Agenda.

---

## 📸 Demonstração do Projeto

![Página inicial da Casa 210](docs/screenshots/inicio.jpg)

<p>
  <img src="docs/screenshots/galeria.jpg" alt="Galeria de fotos" width="68%" />
  <img src="docs/screenshots/celular.jpg" alt="Página inicial no celular" width="20%" />
</p>

**🌐 Acesso ao vivo:** [Visite o site da Casa 210](https://beach-house-host.vercel.app/)

---

## ✨ Principais Funcionalidades

* **Calendário Inteligente:** Bloqueio automático de datas passadas e de dias já reservados.
* **Sincronização em Tempo Real:** Leitura e gravação de eventos no Google Agenda pelo servidor, com uma Service Account (a agenda pode ficar privada; o site só recebe as datas ocupadas).
* **Pedidos seguros:** Validação no servidor, checagem de conflito de datas, proteção anti-robô e e-mail com conteúdo escapado.
* **Notificações Automatizadas:** Disparo instantâneo de e-mails transacionais (via Resend) a cada nova solicitação de reserva.
* **Design Responsivo:** Interface moderna e amigável para dispositivos móveis, garantindo a melhor experiência (UX) para o usuário final.
* **Três idiomas:** português, inglês (`/en/`) e espanhol (`/es/`), inclusive nos e-mails ao hóspede.
* **Preços sem deploy:** diárias e temporadas podem vir de uma planilha do Google.
* **Sinal via Pix (opcional):** o anfitrião aceita o pedido e gera um Pix do Mercado Pago; quando ele é pago, a reserva é confirmada sozinha.
* **Painel da casa:** tela privada em `/admin/` com as próximas reservas e o bloqueio de datas.
* **Guia Local:** Seção dedicada com dicas de turismo, regras da casa e galeria de fotos.

---

## 🛠️ Tecnologias Utilizadas

**Front-end:**
* React (com Vite para build ultra-rápido)
* Tailwind CSS (para estilização utilitária e responsiva)
* React Calendar (para a interface de seleção de datas)
* Lucide React (para a iconografia)

**Back-end & Infraestrutura:**
* Node.js (Vercel Serverless Functions para a API)
* Google Calendar API (Gerenciamento do banco de dados de reservas)
* Mercado Pago Orders API (sinal via Pix, opcional)
* Resend API (Serviço de disparo de e-mails HTTP)
* Vercel (Hospedagem, deploy e Analytics)
* GitHub Actions (lint, testes e build em cada pull request e na `main`)

---

## 🧭 Arquitetura

```
api/          Funções da Vercel: disponibilidade, pedido de reserva, confirmar/recusar, sinal via Pix e painel da casa
admin/        Página do painel da casa (o código fica em src/features/admin)
shared/       Regras usadas pelo site E pela API: preços, datas, validação (com testes)
src/
  i18n/       Textos fixos em português, inglês e espanhol, e a troca de idioma
  data/       Textos e fotos da página (é aqui que se edita o conteúdo)
  features/   Uma pasta por domínio: reserva, casa, regiao, contato
  layout/     Navbar, abertura e rodapé
  ui/         Componentes base: Botao, Cartao, Campo, Aviso, Foto…
tests/        Testes da API, do calendário, do conteúdo e do SEO
vite/seo.js   Schema.org, sitemap, robots e pré-carregamento, gerados no build
```

**Caminho de um pedido:** o site lê as datas ocupadas em `/api/disponibilidade` e envia o pedido a `/api/reservar`.
O servidor valida tudo de novo, recalcula o valor, confere conflitos e cria um evento **pendente** no Google Agenda.
Depois avisa o anfitrião por e-mail, com um link assinado para confirmar, recusar ou pedir o sinal via Pix.
Com o sinal pago, o Mercado Pago avisa `/api/webhook-mercadopago` e o evento passa a confirmado.

| Quero mudar… | Arquivo |
|---|---|
| Preços, temporadas, mínimo de noites | planilha do Google, se configurada, ou `shared/casa.js` |
| Horários, capacidade, percentual e prazo do sinal | `shared/casa.js` |
| Quartos, comodidades, perguntas, avaliações | `src/data/conteudo.js` |
| Títulos, botões e mensagens do site | `src/i18n/pt.js`, `en.js` e `es.js` |
| Mensagens de erro e textos comuns ao servidor | `shared/textos.js` |
| Título e descrição no Google e no WhatsApp | `src/i18n/meta.js` |
| Fotos | `src/assets/galeria/` |
| WhatsApp de contato | `src/features/contato/contato.js` |
| Política de privacidade | `public/privacidade*.html` (3 idiomas) e `shared/privacidade.js` |

O histórico e os próximos passos estão em [docs/PLANO.md](docs/PLANO.md).

---

## 🚀 Como rodar o projeto localmente

Se você deseja clonar e rodar este projeto na sua máquina, siga os passos abaixo:

### Pré-requisitos
Certifique-se de ter o **Node.js 24** (ou mais novo) e o **Git** instalados na sua máquina.

### 1. Clonando o repositório
```bash
git clone https://github.com/IrineuACgasoso/beach-house-host.git
cd beach-house-host
```
### 2. Instalando as dependências
```bash
npm install
```
### 3. Configurando as Variáveis de Ambiente
Copie o arquivo `.env.example` para `.env.local` e preencha as credenciais do Google Cloud e do Resend.
As chaves secretas são lidas **somente no servidor** (`/api`); só variáveis com prefixo `VITE_` chegam ao navegador. O mínimo para funcionar:
```bash
GOOGLE_CALENDAR_ID="seu_id_do_calendario"
CLOUD_RESERVE_MANAGER_MAIL="email_do_bot_google_cloud"
GOOGLE_PRIVATE_KEY="sua_chave_privada_gigante"
RESEND_TO_EMAIL="seu_email_para_receber_notificacoes"
RESEND_API_KEY="sua_chave_do_resend"
```

### 4. Testes, lint e build
```bash
npm test
npm run lint
npm run build
```

### 5. Iniciando o servidor de desenvolvimento
Como o projeto utiliza Vercel Serverless Functions, utilize a CLI da Vercel para emular o ambiente completo na sua máquina:
```bash
vercel dev
```

## 👨‍💻 Autor
Desenvolvido por: Caio Amarante Calderaro

LinkedIn: [Caio Amarante](https://www.linkedin.com/in/caio-amarante-calderaro-b30ba938b/)

E-mail: caioac2006@gmail.com