# SalesPro Teams

SalesPro Teams is a comprehensive sales team management platform designed for tracking profiles, bids, and leads with role-based access control.

## 🚀 Getting Started

Follow these steps to run the project locally on your machine.

### Prerequisites

- **Node.js** (v18 or higher recommended)
- **npm** (comes with Node.js)

### Installation

1. Clone the repository (if you haven't already):
   ```bash
   git clone <repository-url>
   ```

2. Navigate to the project directory:
   ```bash
   cd Sales_Team_FE
   ```

3. Install the dependencies:
   ```bash
   npm install
   ```

### Running the Project

To start the development server, run:

```bash
npm run dev
```

The application will be available at:
**[http://localhost:3000](http://localhost:3000)**

---

## 🛠 Available Scripts

In the project directory, you can run:

| Script | Description |
| :--- | :--- |
| `npm run dev` | Starts the development server using `tsx server.ts`. |
| `npm run build` | Builds the application for production using Vite. |
| `npm run preview` | Previews the production build locally. |
| `npm run lint` | Runs TypeScript type checking. |
| `npm run clean` | Removes the `dist` directory. |

---

## 💻 Tech Stack

- **Frontend**: React 19, Vite, Tailwind CSS 4
- **Backend/Server**: Express.js
- **Animations**: Framer Motion
- **Icons**: Lucide React
- **Charts**: Recharts
- **UI Components**: Radix UI / Shadcn

---

## 📂 Project Structure

- `src/pages`: Contains the main application views (Dashboard, Leads, Bids, etc.).
- `src/components`: Reusable UI components.
- `src/services`: API and business logic handlers.
- `server.ts`: Express server configuration that integrates with Vite.
