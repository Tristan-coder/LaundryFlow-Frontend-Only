import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter/wght.css";
import "./styles/application.css";
import { App } from "./app/App.jsx";

createRoot(document.getElementById("root")).render(<App />);
