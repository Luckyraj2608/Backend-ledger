// const transactionModel = require("../models/transaction.model")
// const ledgerModel = require("../models/ledger.model")
// const accountModel = require("../models/account.model")
// const emailService = require("../services/email.service")
// const mongoose = require("mongoose")

// /**
//  * - Create a new transaction
//  * THE 10-STEP TRANSFER FLOW:
//      * 1. Validate request
//      * 2. Validate idempotency key
//      * 3. Check account status
//      * 4. Derive sender balance from ledger
//      * 5. Create transaction (PENDING)
//      * 6. Create DEBIT ledger entry
//      * 7. Create CREDIT ledger entry
//      * 8. Mark transaction COMPLETED
//      * 9. Commit MongoDB session
//      * 10. Send email notification
//  */

// async function createTransaction(req, res) {

//     /**
//      * 1. Validate request
//      */
//     const { fromAccount, toAccount, amount, idempotencyKey } = req.body

//     if (!fromAccount || !toAccount || !amount || !idempotencyKey) {
//         return res.status(400).json({
//             message: "FromAccount, toAccount, amount and idempotencyKey are required"
//         })
//     }

//     const fromUserAccount = await accountModel.findOne({
//         _id: fromAccount,
//     })

//     const toUserAccount = await accountModel.findOne({
//         _id: toAccount,
//     })

//     if (!fromUserAccount || !toUserAccount) {
//         return res.status(400).json({
//             message: "Invalid fromAccount or toAccount"
//         })
//     }

//     /**
//      * 2. Validate idempotency key
//      */

//     const isTransactionAlreadyExists = await transactionModel.findOne({
//         idempotencyKey: idempotencyKey
//     })

//     if (isTransactionAlreadyExists) {
//         if (isTransactionAlreadyExists.status === "COMPLETED") {
//             return res.status(200).json({
//                 message: "Transaction already processed",
//                 transaction: isTransactionAlreadyExists
//             })

//         }

//         if (isTransactionAlreadyExists.status === "PENDING") {
//             return res.status(200).json({
//                 message: "Transaction is still processing",
//             })
//         }

//         if (isTransactionAlreadyExists.status === "FAILED") {
//             return res.status(500).json({
//                 message: "Transaction processing failed, please retry"
//             })
//         }

//         if (isTransactionAlreadyExists.status === "REVERSED") {
//             return res.status(500).json({
//                 message: "Transaction was reversed, please retry"
//             })
//         }
//     }

//     /**
//      * 3. Check account status
//      */

//     if (fromUserAccount.status !== "ACTIVE" || toUserAccount.status !== "ACTIVE") {
//         return res.status(400).json({
//             message: "Both fromAccount and toAccount must be ACTIVE to process transaction"
//         })
//     }

//     /**
//      * 4. Derive sender balance from ledger
//      */
//     const balance = await fromUserAccount.getBalance()

//     if (balance < amount) {
//         return res.status(400).json({
//             message: `Insufficient balance. Current balance is ${balance}. Requested amount is ${amount}`
//         })
//     }

//     let transaction;
//     try {


//         /**
//          * 5. Create transaction (PENDING)
//          */
//         const session = await mongoose.startSession()
//         session.startTransaction()

//         transaction = (await transactionModel.create([ {
//             fromAccount,
//             toAccount,
//             amount,
//             idempotencyKey,
//             status: "PENDING"
//         } ], { session }))[ 0 ]

//         const debitLedgerEntry = await ledgerModel.create([ {
//             account: fromAccount,
//             amount: amount,
//             transaction: transaction._id,
//             type: "DEBIT"
//         } ], { session })

//         await (() => {
//             return new Promise((resolve) => setTimeout(resolve, 15 * 1000));
//         })()

//         const creditLedgerEntry = await ledgerModel.create([ {
//             account: toAccount,
//             amount: amount,
//             transaction: transaction._id,
//             type: "CREDIT"
//         } ], { session })

//         await transactionModel.findOneAndUpdate(
//             { _id: transaction._id },
//             { status: "COMPLETED" },
//             { session }
//         )


//         await session.commitTransaction()
//         session.endSession()
//     } catch (error) {

//         return res.status(400).json({
//             message: "Transaction is Pending due to some issue, please retry after sometime",
//         })

//     }
//     /**
//      * 10. Send email notification
//      */
//     await emailService.sendTransactionEmail(req.user.email, req.user.name, amount, toAccount)

//     return res.status(201).json({
//         message: "Transaction completed successfully",
//         transaction: transaction
//     })

// }

// async function createInitialFundsTransaction(req, res) {
//     const { toAccount, amount, idempotencyKey } = req.body

//     if (!toAccount || !amount || !idempotencyKey) {
//         return res.status(400).json({
//             message: "toAccount, amount and idempotencyKey are required"
//         })
//     }

//     const toUserAccount = await accountModel.findOne({
//         _id: toAccount,
//     })

//     if (!toUserAccount) {
//         return res.status(400).json({
//             message: "Invalid toAccount"
//         })
//     }

//     const fromUserAccount = await accountModel.findOne({
//         user: req.user._id
//     })

//     if (!fromUserAccount) {
//         return res.status(400).json({
//             message: "System user account not found"
//         })
//     }


//     const session = await mongoose.startSession()
//     session.startTransaction()

//     const transaction = new transactionModel({
//         fromAccount: fromUserAccount._id,
//         toAccount,
//         amount,
//         idempotencyKey,
//         status: "PENDING"
//     })

//     const debitLedgerEntry = await ledgerModel.create([ {
//         account: fromUserAccount._id,
//         amount: amount,
//         transaction: transaction._id,
//         type: "DEBIT"
//     } ], { session })

//     const creditLedgerEntry = await ledgerModel.create([ {
//         account: toAccount,
//         amount: amount,
//         transaction: transaction._id,
//         type: "CREDIT"
//     } ], { session })

//     transaction.status = "COMPLETED"
//     await transaction.save({ session })

//     await session.commitTransaction()
//     session.endSession()

//     return res.status(201).json({
//         message: "Initial funds transaction completed successfully",
//         transaction: transaction
//     })


// }

// module.exports = {
//     createTransaction,
//     createInitialFundsTransaction
// }


















const transactionModel = require("../models/transaction.model");
const ledgerModel = require("../models/ledger.model");
const accountModel = require("../models/account.model");
const emailService = require("../services/email.service");
const mongoose = require("mongoose");

/**
 * CREATE TRANSACTION
 */
async function createTransaction(req, res) {
  const { fromAccount, toAccount, amount, idempotencyKey } = req.body;

  // 1. Validate request
  if (!fromAccount || !toAccount || !amount || !idempotencyKey) {
    return res.status(400).json({
      message: "fromAccount, toAccount, amount, idempotencyKey are required",
    });
  }

  if (amount <= 0) {
    return res.status(400).json({
      message: "Amount must be greater than 0",
    });
  }

  // 2. Check accounts
  const fromUserAccount = await accountModel.findById(fromAccount);
  const toUserAccount = await accountModel.findById(toAccount);

  if (!fromUserAccount || !toUserAccount) {
    return res.status(400).json({
      message: "Invalid fromAccount or toAccount",
    });
  }

  if (
    fromUserAccount.status !== "ACTIVE" ||
    toUserAccount.status !== "ACTIVE"
  ) {
    return res.status(400).json({
      message: "Both accounts must be ACTIVE",
    });
  }

  // 3. Idempotency check
  const existingTxn = await transactionModel.findOne({ idempotencyKey });

  if (existingTxn) {
    return res.status(200).json({
      message: "Transaction already processed",
      transaction: existingTxn,
    });
  }

  // 4. Balance check
  const balance = await fromUserAccount.getBalance();

  if (balance < amount) {
    return res.status(400).json({
      message: `Insufficient balance. Available: ${balance}`,
    });
  }

  let session;
  let transaction;

  try {
    session = await mongoose.startSession();
    session.startTransaction();

    // 5. Create transaction
    transaction = (
      await transactionModel.create(
        [
          {
            fromAccount,
            toAccount,
            amount,
            idempotencyKey,
            status: "PENDING",
          },
        ],
        { session }
      )
    )[0];

    // 6. Debit
    await ledgerModel.create(
      [
        {
          account: fromAccount,
          amount,
          transaction: transaction._id,
          type: "DEBIT",
        },
      ],
      { session }
    );

    // 7. Credit
    await ledgerModel.create(
      [
        {
          account: toAccount,
          amount,
          transaction: transaction._id,
          type: "CREDIT",
        },
      ],
      { session }
    );

    // 8. Update status
    await transactionModel.findByIdAndUpdate(
      transaction._id,
      { status: "COMPLETED" },
      { session }
    );

    // 9. Commit
    await session.commitTransaction();
  } catch (error) {
    if (session) await session.abortTransaction();

    return res.status(500).json({
      message: "Transaction failed, rolled back",
      error: error.message,
    });
  } finally {
    if (session) session.endSession();
  }

  // 10. Send email (non-blocking safe)
  try {
    await emailService.sendTransactionEmail(
      req.user.email,
      req.user.name,
      amount,
      toAccount
    );
  } catch (err) {
    console.log("Email failed:", err.message);
  }

  return res.status(201).json({
    message: "Transaction successful",
    transaction,
  });
}

/**
 * INITIAL FUNDS (SYSTEM USER ONLY)
 */
async function createInitialFundsTransaction(req, res) {
  const { toAccount, amount, idempotencyKey } = req.body;

  if (!toAccount || !amount || !idempotencyKey) {
    return res.status(400).json({
      message: "toAccount, amount, idempotencyKey are required",
    });
  }

  if (amount <= 0) {
    return res.status(400).json({
      message: "Amount must be greater than 0",
    });
  }

  // Idempotency check
  const existingTxn = await transactionModel.findOne({ idempotencyKey });

  if (existingTxn) {
    return res.status(200).json({
      message: "Transaction already processed",
      transaction: existingTxn,
    });
  }

  const toUserAccount = await accountModel.findById(toAccount);

  if (!toUserAccount) {
    return res.status(400).json({
      message: "Invalid toAccount",
    });
  }

  // System user account
  const fromUserAccount = await accountModel.findOne({
    user: req.user._id,
  });

  if (!fromUserAccount) {
    return res.status(400).json({
      message: "System user account not found",
    });
  }

  let session;
  let transaction;

  try {
    session = await mongoose.startSession();
    session.startTransaction();

    transaction = new transactionModel({
      fromAccount: fromUserAccount._id,
      toAccount,
      amount,
      idempotencyKey,
      status: "PENDING",
    });

    await transaction.save({ session });

    await ledgerModel.create(
      [
        {
          account: fromUserAccount._id,
          amount,
          transaction: transaction._id,
          type: "DEBIT",
        },
      ],
      { session }
    );

    await ledgerModel.create(
      [
        {
          account: toAccount,
          amount,
          transaction: transaction._id,
          type: "CREDIT",
        },
      ],
      { session }
    );

    transaction.status = "COMPLETED";
    await transaction.save({ session });

    await session.commitTransaction();
  } catch (error) {
    if (session) await session.abortTransaction();

    return res.status(500).json({
      message: "Initial funds transaction failed",
      error: error.message,
    });
  } finally {
    if (session) session.endSession();
  }

  return res.status(201).json({
    message: "Initial funds added successfully",
    transaction,
  });
}

module.exports = {
  createTransaction,
  createInitialFundsTransaction,
};