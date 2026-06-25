export type Project = {
  title: string;
  year: string;
  slug: string;
  image: string;
  description: string;
  tech: string[];
  live?: string;
  github?: string;
};

// Mined from the legacy site (legacy/index.html). Years are placeholders for now.
export const projects: Project[] = [
  {
    title: "Credit Card Fraud Detection",
    year: "2024",
    slug: "credit-card-fraud-detection",
    image: "/assets/images/fraud.jpg",
    description:
      "Implemented a logistic regression model using Scikit-learn and Pandas achieving 94% accuracy on fraud detection. Built a RESTful API with FastAPI and NumPy to process transaction data and deliver real-time predictions.",
    tech: ["React", "FastAPI", "Scikit-learn", "NumPy", "Docker", "Tailwind CSS"],
    live: "https://credit-card-fraud-detection-f7hj.onrender.com/",
    github: "https://github.com/Not-Prabhpreet/Credit-Card-Fraud-Detection",
  },
  {
    title: "Automated Essay Scorer",
    year: "2024",
    slug: "automated-essay-scorer",
    image: "/assets/images/essay_scorer.jpg",
    description:
      "Built an automated essay grading system leveraging three-layered LSTM neural networks and Random Forest for multi-dimensional scoring of grammar, coherence, and argumentation. Created an intuitive UI with real-time evaluation feedback.",
    tech: ["React", "FastAPI", "TensorFlow", "Docker", "NLTK", "spaCy"],
    live: "https://essay-scorer-frontend.onrender.com/",
    github: "https://github.com/Not-Prabhpreet/Automated-Essay-Scoring",
  },
  {
    title: "Multiple Disease Predictor",
    year: "2023",
    slug: "multiple-disease-predictor",
    image: "/assets/images/Multiple_Disease.jpg",
    description:
      "Created a machine learning web app achieving 82.5% accuracy predicting Diabetes/Heart Disease and 85% for Parkinson's, using SVM and Random Forest algorithms with interactive visualization features.",
    tech: ["Python", "Streamlit", "Scikit-Learn", "Pandas", "Matplotlib"],
    live: "https://multiple-disease-prediction-2qhhx84xr6gnb6u7n4e5sz.streamlit.app/",
    github: "https://github.com/Not-Prabhpreet/Multiple-Disease-Prediction",
  },
  {
    title: "Chat with Multiple PDFs",
    year: "2023",
    slug: "chat-with-multiple-pdfs",
    image: "/assets/images/chat_w_pdf.jpg",
    description:
      "Created an AI-powered document interaction system that lets users hold natural conversations with multiple PDF documents simultaneously, using advanced language models and vector similarity search.",
    tech: ["Python", "LangChain", "Streamlit", "FAISS", "Google Gemini API"],
    live: "https://chat-with-pdfs-dlalukfv6fe3adcp88uagc.streamlit.app/",
    github: "https://github.com/Not-Prabhpreet/Chat-With-PDFs",
  },
  {
    title: "Recursion Tree Visualizer",
    year: "2023",
    slug: "recursion-tree-visualizer",
    image: "/assets/images/recviz.jpg",
    description:
      "Developed an interactive visualization tool helping 100+ students understand recursive algorithms through function call trees and step-by-step execution, with real-time visualization, custom function input, and predefined examples.",
    tech: ["Python", "Flask", "GraphViz", "JavaScript", "HTML/CSS", "Docker"],
    live: "https://recursion-tree-visualizer.onrender.com/",
    github: "https://github.com/Not-Prabhpreet/Recursion-Tree-Visualizer",
  },
  {
    title: "Alice: Weather Assistant",
    year: "2022",
    slug: "alice-weather-assistant",
    image: "/assets/images/Alice.jpg",
    description:
      "Built an Arduino-based weather assistant featuring two-way voice interaction and real-time sensor data processing. Won third place in the Nasdaq (Verafin) Programming Contest.",
    tech: ["Python", "Arduino", "Streamlit", "pyttsx3", "SpeechRecognition"],
    live: "https://www.youtube.com/watch?v=laVr8bjMcGY",
    github: "https://github.com/Not-Prabhpreet/ENGI-1020-Project",
  },
  {
    title: "The Four Game",
    year: "2022",
    slug: "the-four-game",
    image: "/assets/images/four.jpg",
    description:
      "Developed a digital version of the classic Four board game with AI opponents at multiple difficulty levels, a color-blind friendly mode, and game-state saving. Implemented in Java using OOP principles.",
    tech: ["Java", "Swing"],
  },
  {
    title: "Portfolio Website",
    year: "2024",
    slug: "portfolio-website",
    image: "/assets/images/portfolio.png",
    description:
      "Designed and built a responsive portfolio from scratch using Figma prototypes and semantic HTML/CSS. Developed an interactive experience with GSAP scroll animations and dynamic SVG illustrations.",
    tech: ["HTML", "CSS", "JavaScript", "GSAP", "Figma"],
    live: "https://prabh.lol/",
    github: "https://github.com/Not-Prabhpreet/Portfolio",
  },
];
