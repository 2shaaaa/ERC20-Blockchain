async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying with", deployer.address);

  const initialSupply = 1000000; // 1,000,000 MTK
  const MyToken = await ethers.getContractFactory("MyToken");
  const token = await MyToken.deploy(initialSupply);
  await token.waitForDeployment();

  console.log("Token address:", await token.getAddress());
}
main().catch((e) => { console.error(e); process.exitCode = 1; });
