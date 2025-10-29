import React, { useEffect, useState } from "react";
import { ethers } from "ethers";
import { getProvider } from "../utils/getProvider";
import MyToken from "../artifacts/contracts/MyToken.sol/MyToken.json";

const TxHistory = ({ contractAddress, currentAccount }) => {
  const [txs, setTxs] = useState([]);

  useEffect(() => {
    const loadTransactions = async () => {
      if (!currentAccount || !contractAddress) return;

      const provider = getProvider();
      const contract = new ethers.Contract(contractAddress, MyToken.abi, await provider);

      // Lấy tất cả event Transfer có liên quan đến user
      const sentFilter = contract.filters.Transfer(currentAccount, null);
      const receivedFilter = contract.filters.Transfer(null, currentAccount);

      const sentTxs = await contract.queryFilter(sentFilter, -10000);     // đọc 10k block gần nhất
      const receivedTxs = await contract.queryFilter(receivedFilter, -10000);

      // Gộp & sắp xếp theo blockNumber giảm dần
      const allTxs = [...sentTxs, ...receivedTxs]
        .map((tx) => ({
          hash: tx.transactionHash,
          from: tx.args[0],
          to: tx.args[1],
          value: ethers.formatUnits(tx.args[2], 18),
          block: tx.blockNumber,
        }))
        .sort((a, b) => b.block - a.block);

      setTxs(allTxs);
    };

    loadTransactions();
  }, [currentAccount, contractAddress]);

  return (
    <div className="mt-6">
      <h3 className="text-xl font-bold mb-3">📜 Transaction History</h3>
      {txs.length === 0 ? (
        <p>No transactions found for this account.</p>
      ) : (
        <table className="min-w-full text-sm border-collapse border border-gray-400">
          <thead className="bg-gray-200">
            <tr>
              <th className="border p-2">Block</th>
              <th className="border p-2">From</th>
              <th className="border p-2">To</th>
              <th className="border p-2">Value</th>
              <th className="border p-2">Tx Hash</th>
            </tr>
          </thead>
          <tbody>
            {txs.map((tx, i) => (
              <tr key={i}>
                <td className="border p-2 text-center">{tx.block}</td>
                <td className="border p-2">{tx.from.slice(0, 8)}...</td>
                <td className="border p-2">{tx.to.slice(0, 8)}...</td>
                <td className="border p-2 text-right">{tx.value}</td>
                <td className="border p-2">
                  <a
                    href={`https://etherscan.io/tx/${tx.hash}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-500"
                  >
                    {tx.hash.slice(0, 10)}...
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default TxHistory;
