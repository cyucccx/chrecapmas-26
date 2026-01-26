import { motion } from 'framer-motion';

export const SlideLayout = ({ children, className = "" }) => {
    return (
        <div className={`w-full h-full flex flex-col items-center justify-center p-8 text-center text-white ${className}`}>
            {children}
        </div>
    );
};

export const IntroSlide = ({ data }) => (
    <SlideLayout className="bg-gradient-to-br from-indigo-500 to-purple-600">
        <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl font-bold mb-4"
        >
            {data.title || "Your 2026 Recap"}
        </motion.h1>
        <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-xl"
        >
            {data.description}
        </motion.p>
    </SlideLayout>
);

export const StatSlide = ({ data }) => (
    <SlideLayout className="bg-gradient-to-br from-pink-500 to-rose-600">
        <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 20 }}
        >
            <h2 className="text-2xl font-semibold mb-2">{data.title}</h2>
            {data.count && <div className="text-8xl font-black my-4">{data.count}</div>}
            <div className="text-3xl font-bold">{data.label}</div>
        </motion.div>
    </SlideLayout>
);

export const SummarySlide = ({ data }) => (
    <SlideLayout className="bg-black">
        <motion.h1
            className="text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-500"
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ repeat: Infinity, duration: 2 }}
        >
            {data.title || "Wrapped"}
        </motion.h1>
    </SlideLayout>
);

export const DefaultSlide = ({ data }) => (
    <SlideLayout className="bg-slate-800">
        <h2 className="text-2xl">{data.title}</h2>
        <pre className="text-xs text-left mt-4 text-slate-400 overflow-auto max-h-60">
            {JSON.stringify(data, null, 2)}
        </pre>
    </SlideLayout>
);
