import React, { useState, useEffect } from 'react';
// Import ethers theo cách tổng quát hơn
import * as ethers from 'ethers';
// Bỏ import './App.css'; vì chúng ta sẽ nhúng CSS bên dưới

// --- ĐỊA CHỈ VÀ CẤU HÌNH CẦN THIẾT ---
// VUI LÒNG CẬP NHẬT ĐỊA CHỈ NÀY SAU MỖI LẦN TRIỂN KHAI LÊN HARDHAT NODE MỚI!
const CONTRACT_ADDRESS = "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0"; 
const TOKEN_DECIMALS = 18; 
const TOKEN_SYMBOL = "CRT";

// *******************************************************************
// ABI ĐÃ ĐƯỢC CẬP NHẬT VỚI CÁC HÀM MỚI (buyTokens, withdraw, Ownable)
const MyTokenABI = [
    // Old functions
    "function name() view returns (string)",
    "function symbol() view returns (string)",
    "function decimals() view returns (uint8)",
    "function totalSupply() view returns (uint256)",
    "function balanceOf(address owner) view returns (uint256)",
    "function transfer(address to, uint256 amount) returns (bool)",
    "function approve(address spender, uint256 amount) returns (bool)",
    "function allowance(address owner, address spender) view returns (uint256)",
    "function transferFrom(address from, address to, uint256 amount) returns (bool)",
    
    // New functions from Ownable
    "function owner() view returns (address)",
    "function renounceOwnership()",
    "function transferOwnership(address newOwner)",

    // New functions for buying/withdrawing
    "function WEI_PER_TOKEN() view returns (uint256)",
    "function buyTokens() payable",
    "function withdraw()",

    // Events
    "event Approval(address indexed owner, address indexed spender, uint256 value)",
    "event Transfer(address indexed from, address indexed to, uint256 value)",
    "event OwnershipTransferred(address indexed previousOwner, address indexed newOwner)"
];
// *******************************************************************

// Lấy các hàm cần thiết từ object ethers
const { BrowserProvider, Contract, parseUnits, formatUnits, parseEther } = ethers;

// --- COMPONENT CSS (THAY THẾ CHO App.css) ---
// Nhúng CSS trực tiếp để tránh lỗi import
const AppStyles = () => (
    <style>{`
        :root {
            --primary-color: #007bff;
            --primary-hover: #0056b3;
            --light-bg: #ffffff;
            --gray-bg: #f8f9fa;
            --text-color: #212529;
            --border-color: #dee2e6;
            --error-color: #dc3545;
            --success-color: #28a745;
            --warning-color: #ffc107;
            --blue-color: #0d6efd;
            --green-color: #198754;
            --red-color: #dc3545;
        }

        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            background-color: var(--gray-bg);
            color: var(--text-color);
            margin: 0;
            padding: 20px;
        }

        .App {
            max-width: 900px;
            margin: 0 auto;
            background-color: var(--light-bg);
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
            padding: 24px;
        }

        h1 {
            color: var(--primary-color);
            text-align: center;
            font-size: 2rem;
            margin-bottom: 24px;
        }

        h2, h3 {
            color: var(--text-color);
            border-bottom: 2px solid var(--gray-bg);
            padding-bottom: 8px;
            margin-top: 32px;
        }

        .header-bar {
            display: flex;
            justify-content: space-between;
            align-items: center;
            background-color: var(--gray-bg);
            padding: 12px 16px;
            border-radius: 6px;
            margin-bottom: 16px;
        }

        .header-bar p {
            margin: 0;
            font-size: 1.1rem;
        }

        .status-message {
            text-align: center;
            padding: 12px;
            border-radius: 6px;
            font-weight: 500;
            margin-bottom: 20px;
            background-color: #fff3cd;
            color: #664d03;
            border: 1px solid #ffecb5;
        }

        .status-message:empty {
            display: none;
        }

        .container {
            padding: 0;
        }

        .input-group {
            display: flex;
            flex-direction: column;
            gap: 12px;
            margin-bottom: 16px;
        }

        .input-group-inline {
            display: flex;
            align-items: center;
            gap: 12px;
            margin-bottom: 16px;
        }

        .input-group-inline p {
            margin: 0;
        }

        input[type="text"],
        input[type="number"] {
            width: 100%;
            padding: 12px 16px;
            border: 1px solid var(--border-color);
            border-radius: 6px;
            font-size: 1rem;
            box-sizing: border-box; /* Đảm bảo padding không làm thay đổi width */
        }

        button {
            padding: 12px 20px;
            font-size: 1rem;
            font-weight: 600;
            color: var(--light-bg);
            background-color: var(--primary-color);
            border: none;
            border-radius: 6px;
            cursor: pointer;
            transition: background-color 0.2s ease;
        }

        button:hover {
            background-color: var(--primary-hover);
        }

        button:disabled {
            background-color: #a0a0a0;
            cursor: not-allowed;
        }

        .input-group-inline button {
            flex-shrink: 0; /* Ngăn button bị co lại */
        }

        .subtitle {
            font-style: italic;
            color: #6c757d;
            margin-top: -12px;
            margin-bottom: 16px;
        }

        .mt-4 {
            margin-top: 24px;
        }

        hr {
            border: none;
            border-top: 1px solid var(--border-color);
            margin: 32px 0;
        }

        .history-table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 20px;
            font-size: 0.9rem;
        }

        .history-table th,
        .history-table td {
            border: 1px solid var(--border-color);
            padding: 10px 12px;
            text-align: left;
            word-break: break-all;
        }

        .history-table th {
            background-color: var(--gray-bg);
        }

        .history-table td a {
            color: var(--primary-color);
            text-decoration: none;
        }

        .history-table td a:hover {
            text-decoration: underline;
        }

        .history-table tr:nth-child(even) {
            background-color: var(--gray-bg);
        }
    `}</style>
);


function App() {
    const [provider, setProvider] = useState(null);
    const [signer, setSigner] = useState(null);
    const [userAddress, setUserAddress] = useState('');
    const [userBalance, setUserBalance] = useState('0');
    
    // State cho phần 1 & 2 (Approve/Allowance)
    const [spenderAddress, setSpenderAddress] = useState('');
    const [amountToApprove, setAmountToApprove] = useState('');
    const [allowance, setAllowance] = useState('0');
    
    // State cho phần 4 (transferFrom)
    const [ownerAddressForTransfer, setOwnerAddressForTransfer] = useState('');
    const [recipientAddress, setRecipientAddress] = useState('');
    const [transferAmount, setTransferAmount] = useState('');

    // --- STATE MỚI CHO CHỨC NĂNG MUA TOKEN ---
    const [ethToSpend, setEthToSpend] = useState(''); // Số ETH người dùng muốn chi
    const [tokenRate, setTokenRate] = useState(0); // Tỷ giá (để hiển thị)

    // State chung
    const [status, setStatus] = useState('Vui lòng kết nối ví để bắt đầu.');
    const [activityHistory, setActivityHistory] = useState([]);


    // --- HÀM TẠO CONTRACT INSTANCE ---
    const getTokenContract = (useSigner = false) => {
        if (!provider && !signer) return null; // Sửa lỗi: đảm bảo có provider hoặc signer
        
        // Ưu tiên signer nếu được yêu cầu và tồn tại
        const currentProvider = useSigner && signer ? signer : provider; 
        
        if (!currentProvider) return null; 
        return new Contract(CONTRACT_ADDRESS, MyTokenABI, currentProvider);
    };

    // --- HÀM LẤY SỐ DƯ ---
    const fetchUserBalance = async (contractInstance, address) => {
        // Thêm kiểm tra contractInstance
        if (!contractInstance || !address) return;
        try {
            const balance = await contractInstance.balanceOf(address);
            setUserBalance(formatUnits(balance, TOKEN_DECIMALS));
        } catch (error) {
            console.error("Lỗi khi lấy số dư:", error);
            setUserBalance('Lỗi');
        }
    }
    
    // --- HÀM LẤY TỶ GIÁ TOKEN ---
    const fetchTokenRate = async (contractInstance) => {
         if (!contractInstance) return;
        try {
            const rateInWei = await contractInstance.WEI_PER_TOKEN();
            const ethValue = parseEther("1"); 
            // Sử dụng BigInt cho phép chia an toàn
            const rate = ethValue / rateInWei; 
            setTokenRate(rate.toString()); 
        } catch (error) {
            console.error("Loi lay ty gia:", error);
            setTokenRate("N/A"); // Đặt giá trị lỗi
        }
    };

    // --- HÀM LẤY LỊCH SỬ GIAO DỊCH (EVENTS) ---
    const fetchActivityHistory = async (contractInstance, userAddress) => {
        if (!contractInstance || !userAddress || !provider) return; // Cần provider để getBlock
        
        setStatus("Đang tải lịch sử giao dịch...");
        try {
            // 1. Tạo bộ lọc Approval (User là Owner)
            const approvalFilter = contractInstance.filters.Approval(userAddress, null);
            
            // 2. Tạo bộ lọc Transfer (User là người gửi 'from')
            const transferOutFilter = contractInstance.filters.Transfer(userAddress, null);

            // 3. Tạo bộ lọc Transfer (User là người nhận 'to')
            const transferInFilter = contractInstance.filters.Transfer(null, userAddress);

            // 4. Query tất cả các logs
            const approvalLogs = await contractInstance.queryFilter(approvalFilter, 'earliest', 'latest');
            const transferOutLogs = await contractInstance.queryFilter(transferOutFilter, 'earliest', 'latest');
            const transferInLogs = await contractInstance.queryFilter(transferInFilter, 'earliest', 'latest');

            // 5. Xử lý và gộp logs
            const allLogs = [
                ...approvalLogs.map(log => ({ ...log, type: 'Approval' })),
                ...transferOutLogs.map(log => ({ ...log, type: 'Transfer' })),
                ...transferInLogs.map(log => ({ ...log, type: 'Transfer' }))
            ];
            
            // --- BƯỚC MỚI: LẤY TIMESTAMPS ---
            const uniqueBlockNumbers = [...new Set(allLogs.map(log => log.blockNumber))];
            const blockPromises = uniqueBlockNumbers.map(blockNumber => provider.getBlock(blockNumber));
            const blocks = await Promise.all(blockPromises);
            
            const timestampMap = blocks.reduce((acc, block) => {
                if (block) { 
                   acc[block.number] = block.timestamp;
                }
                return acc;
            }, {});
            // --- KẾT THÚC BƯỚC MỚI ---


            // 6. Sắp xếp theo blockNumber mới nhất
            allLogs.sort((a, b) => b.blockNumber - a.blockNumber);

            // 7. Map logs đã gộp
            const formattedHistory = allLogs.map(log => {
                const parsedLog = contractInstance.interface.parseLog(log);
                
                const timestamp = timestampMap[log.blockNumber] || 0; 
                const date = timestamp ? new Date(timestamp * 1000).toLocaleString('vi-VN') : 'Đang chờ';


                let entry = {
                    txHash: log.transactionHash,
                    blockNumber: log.blockNumber,
                    type: log.type,
                    value: formatUnits(parsedLog.args.value, TOKEN_DECIMALS),
                    timestamp: date 
                };

                if (log.type === 'Approval') {
                    entry.detail = `Cấp quyền cho ${parsedLog.args.spender.substring(0, 6)}...`;
                    entry.from = parsedLog.args.owner;
                    entry.to = parsedLog.args.spender;
                } else if (log.type === 'Transfer') {
                    const isSent = parsedLog.args.from.toLowerCase() === userAddress.toLowerCase();
                    entry.detail = isSent ? `Gửi tới ${parsedLog.args.to.substring(0, 6)}...` : `Nhận từ ${parsedLog.args.from.substring(0, 6)}...`;
                    entry.from = parsedLog.args.from;
                    entry.to = parsedLog.args.to;
                    entry.isSent = isSent;
                }
                return entry;
            });
            
            const uniqueHistory = formattedHistory.filter((v,i,a)=>a.findIndex(t=>(t.txHash === v.txHash && t.type === v.type))===i);

            setActivityHistory(uniqueHistory);
            setStatus("Đã tải lịch sử giao dịch.");

        } catch (error) {
            console.error("Lỗi tải lịch sử giao dịch:", error);
            setStatus("Lỗi khi tải lịch sử giao dịch.");
        }
    };


    // --- HÀM KIỂM TRA ALLOWANCE (READ) ---
    const checkAllowance = async () => {
        if (!signer || !spenderAddress) {
            setStatus("Vui lòng kết nối ví và nhập địa chỉ Spender.");
            return;
        }
        setStatus("Đang kiểm tra Allowance...");

        try {
            const tokenContract = getTokenContract(); 
            if (!tokenContract) return; 
            const allowanceValue = await tokenContract.allowance(userAddress, spenderAddress);
            setAllowance(formatUnits(allowanceValue, TOKEN_DECIMALS)); 
            setStatus(`Allowance hiện tại cho ${spenderAddress.substring(0, 10)}...: ${formatUnits(allowanceValue, TOKEN_DECIMALS)} ${TOKEN_SYMBOL}`);
        } catch (error) {
            console.error("Lỗi khi kiểm tra Allowance:", error);
            setStatus("Lỗi khi kiểm tra Allowance.");
        }
    };

    // --- HÀM CẤP QUYỀN APPROVE (WRITE) ---
    const handleApprove = async () => {
        if (!signer || !spenderAddress || !amountToApprove) {
            setStatus("Vui lòng nhập đầy đủ thông tin.");
            return;
        }
        setStatus("Đang gửi giao dịch Approve...");

        try {
            const amount = parseUnits(amountToApprove, TOKEN_DECIMALS); 
            const tokenContract = getTokenContract(true); 
            if (!tokenContract) return; 

            const tx = await tokenContract.approve(spenderAddress, amount);
            
            setStatus(`Đang đợi giao dịch xác nhận (Hash: ${tx.hash.substring(0, 10)}...)`);
            await tx.wait(); 

            setStatus(`✅ Approve thành công! Spender ${spenderAddress.substring(0, 10)}... đã được cấp quyền ${amountToApprove} ${TOKEN_SYMBOL}.`);
            
            const providerContract = getTokenContract(false);
            await fetchActivityHistory(providerContract, userAddress); 
            await checkAllowance();
            await fetchUserBalance(providerContract, userAddress); 

        } catch (error) {
            console.error("Lỗi Approve:", error);
            setStatus(`❌ Giao dịch Approve thất bại: ${error.message || error}`);
        }
    };

    // --- HÀM TRANSFERFROM (SPENDER WRITE) ---
    const handleTransferFrom = async () => {
        if (!signer || !ownerAddressForTransfer || !recipientAddress || !transferAmount) {
            setStatus("Vui lòng nhập đầy đủ Owner, Recipient và Amount.");
            return;
        }
        setStatus("Đang gửi giao dịch TransferFrom...");

        try {
            const amount = parseUnits(transferAmount, TOKEN_DECIMALS); 
            const tokenContract = getTokenContract(true); 
            if (!tokenContract) return; 

            const tx = await tokenContract.transferFrom(
                ownerAddressForTransfer, 
                recipientAddress,        
                amount                   
            );
            
            setStatus(`Đang đợi xác nhận TransferFrom (Hash: ${tx.hash.substring(0, 10)}...)`);
            await tx.wait();

            setStatus(`✅ TransferFrom thành công! Đã chuyển ${transferAmount} ${TOKEN_SYMBOL} từ Owner sang Recipient.`);
            
            const providerContract = getTokenContract(false);
            await fetchUserBalance(providerContract, userAddress); 
            await fetchActivityHistory(providerContract, userAddress); 
        } catch (error) {
            console.error("Lỗi TransferFrom:", error);
            setStatus(`❌ Giao dịch TransferFrom thất bại. Lỗi: ${error.message || error}`);
        }
    };

    // --- HÀM MỚI: MUA TOKEN (WRITE + GỬI ETH) ---
    const handleBuyTokens = async () => {
        if (!signer || !ethToSpend || parseFloat(ethToSpend) <= 0) {
            setStatus("Vui lòng nhập số ETH hợp lệ để mua.");
            return;
        }
        setStatus("Đang gửi yêu cầu mua token...");

        try {
            const ethValue = parseEther(ethToSpend);
            const tokenContract = getTokenContract(true); 
            if (!tokenContract) return; 

            const tx = await tokenContract.buyTokens({
                value: ethValue
            });

            setStatus(`Đang đợi giao dịch mua (Hash: ${tx.hash.substring(0, 10)}...)`);
            await tx.wait();

            setStatus(`✅ Mua thành công! Bạn đã nhận được token.`);

            const providerContract = getTokenContract(false);
            await fetchUserBalance(providerContract, userAddress);
            await fetchActivityHistory(providerContract, userAddress);
            setEthToSpend(''); 

        } catch (error) {
            console.error("Lỗi khi mua token:", error);
            setStatus(`❌ Giao dịch mua thất bại: ${error.message || error}`);
        }
    };


    // --- KẾT NỐI VÍ ---
    const connectWallet = async () => {
        if (window.ethereum) {
            try {
                const provider = new BrowserProvider(window.ethereum);
                const signer = await provider.getSigner();
                const address = await signer.getAddress();
                
                setProvider(provider);
                setSigner(signer);
                setUserAddress(address);
                setStatus(`✅ Đã kết nối với: ${address.substring(0, 10)}...`);

                const tokenContract = new Contract(CONTRACT_ADDRESS, MyTokenABI, provider);
                
                await fetchUserBalance(tokenContract, address);
                await fetchActivityHistory(tokenContract, address); 
                await fetchTokenRate(tokenContract); 

            } catch (error) {
                console.error("Lỗi kết nối ví:", error);
                setStatus("❌ Lỗi kết nối ví. Vui lòng kiểm tra MetaMask.");
            }
        } else {
            setStatus("❌ Vui lòng cài đặt MetaMask!");
        }
    };
    
    // Tự động kết nối lại khi thay đổi tài khoản/mạng
    useEffect(() => {
        if (window.ethereum) {
            const handleAccountsChanged = (accounts) => {
                if (accounts.length > 0) {
                    connectWallet();
                } else {
                    setSigner(null);
                    setProvider(null); 
                    setUserAddress('');
                    setStatus('Vui lòng kết nối ví.');
                    setUserBalance('0'); 
                    setActivityHistory([]); 
                }
            };
    
            const handleChainChanged = () => {
                connectWallet(); 
            };

            window.ethereum.on('accountsChanged', handleAccountsChanged);
            window.ethereum.on('chainChanged', handleChainChanged);

            return () => {
                if (window.ethereum.removeListener) {
                    window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
                    window.ethereum.removeListener('chainChanged', handleChainChanged);
                }
            };
        }
    }, []); // Chỉ chạy một lần


    return (
        <div className="App">
            {/* Nhúng CSS vào đây */}
            <AppStyles /> 
            
            <h1>Ứng dụng CRUD ERC20</h1>
            
            <div className="header-bar">
                <button onClick={connectWallet} disabled={!!signer}>
                    {signer ? `Connected: ${userAddress.substring(0, 6)}...` : "Kết nối Ví MetaMask"}
                </button>
                <p>Số dư: <strong>{userBalance} {TOKEN_SYMBOL}</strong></p>
            </div>
            <p className="status-message">{status}</p>

            {signer && (
                <div className="container">
                    
                    {/* ĐÃ SẮP XẾP LẠI BỐ CỤC THEO THỨ TỰ 1, 2, 3, 4, 5
                    */}

                    {/* ------------------------------------------- */}
                    {/* PHẦN 1: OWNER CẤP QUYỀN (APPROVE) */}
                    {/* ------------------------------------------- */}
                    <h2>1. Cấp quyền (Approve)</h2>
                    <p className="subtitle">Chủ sở hữu (Owner): <strong>{userAddress}</strong></p>
                    <div className="input-group">
                        <input
                            type="text"
                            placeholder="Địa chỉ Spender (người được cấp quyền)"
                            value={spenderAddress}
                            onChange={(e) => setSpenderAddress(e.target.value)}
                        />
                        <input
                            type="number"
                            placeholder={`Số lượng ${TOKEN_SYMBOL} muốn cấp quyền`}
                            value={amountToApprove}
                            onChange={(e) => setAmountToApprove(e.target.value)}
                        />
                        <button onClick={handleApprove}>Approve</button>
                    </div>

                    {/* ------------------------------------------- */}
                    {/* PHẦN 2: KIỂM TRA QUYỀN (ALLOWANCE) */}
                    {/* ------------------------------------------- */}
                    <h3 className="mt-4">2. Kiểm tra quyền (Allowance)</h3>
                    <div className="input-group-inline">
                        <button onClick={checkAllowance} disabled={!spenderAddress}>
                            Kiểm tra Allowance cho Spender
                        </button>
                        <p>Allowance: <strong>{allowance} {TOKEN_SYMBOL}</strong></p>
                    </div>

                    <hr/>

                    {/* ------------------------------------------- */}
                    {/* PHẦN 3: LỊCH SỬ GIAO DỊCH (EVENTS) */}
                    {/* ------------------------------------------- */}
                    <h2>3. Lịch sử Hoạt động (Tất cả giao dịch)</h2>
                    <table className="history-table">
                        <thead>
                            <tr>
                                <th>Thời gian</th> {/* <-- CỘT MỚI */}
                                <th>Loại</th>
                                <th>Chi tiết</th>
                                <th>Giá trị</th>
                                <th>Tx Hash</th>
                            </tr>
                        </thead>
                        <tbody>
                            {activityHistory.length > 0 ? (
                                activityHistory.map((item, index) => (
                                    <tr key={index}>
                                        <td>{item.timestamp}</td> {/* <-- DỮ LIỆU MỚI */}
                                        <td>
                                            {item.type === 'Transfer' ? 
                                                (item.isSent ? <strong style={{color: 'red'}}>GỬI</strong> : <strong style={{color: 'green'}}>NHẬN</strong>) : 
                                                (<span style={{color: 'blue'}}>CẤP QUYỀN</span>)
                                            }
                                        </td>
                                        <td>{item.detail}</td>
                                        <td>{item.value} {TOKEN_SYMBOL}</td>
                                        <td>
                                            <a 
                                                href={`https://etherscan.io/tx/${item.txHash}`} 
                                                target="_blank" 
                                                rel="noopener noreferrer"
                                            >
                                                {item.txHash.substring(0, 10)}...
                                            </a>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="5">Chưa có hoạt động nào cho tài khoản này.</td> {/* <-- Cập nhật colSpan="5" */}
                                </tr>
                            )}
                        </tbody>
                    </table>

                    <hr/>

                    {/* ------------------------------------------- */}
                    {/* PHẦN 4: SPENDER THỰC HIỆN CHUYỂN KHOẢN */}
                    {/* ------------------------------------------- */}
                    <h2>4. Chi tiêu Token được ủy quyền (`transferFrom`)</h2>
                    <p className="subtitle">
                        *LƯU Ý: Ví của bạn phải đang kết nối với tài khoản <strong>Spender</strong> đã được cấp quyền.
                    </p>
                    <div className="input-group">
                        <input
                            type="text"
                            placeholder="Địa chỉ Owner (Người đã Approve)"
                            value={ownerAddressForTransfer}
                            onChange={(e) => setOwnerAddressForTransfer(e.target.value)}
                        />
                        <input
                            type="text"
                            placeholder="Địa chỉ Recipient (Người nhận Token)"
                            value={recipientAddress}
                            onChange={(e) => setRecipientAddress(e.g.target.value)}
                        />
                        <input
                            type="number"
                            placeholder={`Số lượng ${TOKEN_SYMBOL} muốn chuyển`}
                            value={transferAmount}
                            onChange={(e) => setTransferAmount(e.target.value)}
                        />
                        <button onClick={handleTransferFrom}>
                            TRANSFER FROM (Rút Token)
                        </button>
                    </div>

                    <hr/>

                    {/* --- PHẦN 5: MUA TOKEN --- */}
                    <h2>5. Mua Token (Tỷ giá: 1 ETH = {tokenRate} {TOKEN_SYMBOL})</h2>
                    <div className="input-group-inline">
                        <input
                            type="number"
                            placeholder="Nhập số ETH muốn mua (ví dụ: 0.1)"
                            value={ethToSpend}
                            onChange={(e) => setEthToSpend(e.target.value)}
                        />
                        <button onClick={handleBuyTokens}>
                            Mua {TOKEN_SYMBOL}
                        </button>
                    </div>

                </div>
            )}
        </div>
    );
}

export default App;

