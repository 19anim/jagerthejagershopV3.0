/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        'mainOrange': "#ec6a1f",
        'mainOrange-50': "#f4b487",
        'mainGreen': "#14211b",
        'night': "#0c1511",
        'surface': "#14211b",
        'raise': "#1d2e26",
        'edge': "#2c4036",
        'soft': "#b3c0b6",
        'onAccent': "#170b03",
        'midGreen': "#31533e",
        'cream': "#f3efe3",
        'warmGold': "#b8922e",
        'ink': "#182018",
        'wheat': "#f5deb3"
      },
      fontFamily: {
        heading: ["Bricolage Grotesque Variable", "Be Vietnam Pro", "sans-serif"],
        body: ["Be Vietnam Pro", "Arial", "sans-serif"],
      },
    },
  },
  plugins: [
    function({addUtilities}){
      const newUtilities = {
        ".scrollbar-black": {
          scrollbarColor: "black transparent" 
        },
        ".scrollbar-gray": {
          scrollbarColor: "#6d6d6d transparent" 
        },
        ".scrollbar-webkit": {
          "&::-webkit-scrollbar": {
            width: "15px"
          },
          "&::-webkit-scrollbar-track": {
            background: "white"
          },
          "&::-webkit-scrollbar-thumb": {
            backgroundColor: "rgb(31 41 55)",
            borderRadius: "20px",
            border: "1px solid white"
          }
        }
      }

      addUtilities(newUtilities, ["responsive", "hover"])
    }
  ],
};
