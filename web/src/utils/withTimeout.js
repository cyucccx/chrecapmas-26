export async function withTimeout(operation, milliseconds = 20000, message = '資料讀取逾時，請檢查網路後重試。') {
    let timer;
    try {
        return await Promise.race([
            operation,
            new Promise((_, reject) => { timer = setTimeout(() => {
                const error = new Error(message);
                error.code = 'recap/timeout';
                reject(error);
            }, milliseconds); }),
        ]);
    } finally { clearTimeout(timer); }
}
