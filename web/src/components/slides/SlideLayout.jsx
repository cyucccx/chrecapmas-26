const SlideLayout = ({ children, className = "" }) => {
    return (
        <div className={`slide-layout ${className}`}>
            {children}
        </div>
    );
};

export default SlideLayout;
