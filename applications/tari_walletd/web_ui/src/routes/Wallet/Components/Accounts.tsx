//  Copyright 2022. The Tari Project
//
//  Redistribution and use in source and binary forms, with or without modification, are permitted provided that the
//  following conditions are met:
//
//  1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following
//  disclaimer.
//
//  2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the
//  following disclaimer in the documentation and/or other materials provided with the distribution.
//
//  3. Neither the name of the copyright holder nor the names of its contributors may be used to endorse or promote
//  products derived from this software without specific prior written permission.
//
//  THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES,
//  INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
//  DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL,
//  SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
//  SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY,
//  WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE
//  USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.

import { useErrorNotification } from "@/contexts/ErrorNotificationContext";
import { useAccountsCreate, useAccountsList, useAccountsSetDefault } from "@api/hooks/useAccounts";
import queryClient from "@api/queryClient";
import CopyAddress from "@components/CopyAddress";
import FetchStatusCheck from "@components/FetchStatusCheck";
import { BoxHeading2, DataTableCell } from "@components/StyledComponents";
import { ChevronRight } from "@mui/icons-material";
import AddIcon from "@mui/icons-material/Add";
import StarIcon from "@mui/icons-material/Star";
import StarBorderIcon from "@mui/icons-material/StarBorder";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Fade from "@mui/material/Fade";
import IconButton from "@mui/material/IconButton";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import { AccountInfo, shortenSubstateId, substateIdToString } from "@tari-project/ootle-ts-bindings";
import { useState } from "react";
import { Form, Link } from "react-router-dom";

function Account({
  account,
  isSettingDefault,
  onSetDefault,
}: {
  account: AccountInfo;
  isSettingDefault: boolean;
  onSetDefault: (account: AccountInfo) => void;
}) {
  const {
    account: { name, component_address, is_default },
    address,
  } = account;
  const accountLabel = name || shortenSubstateId(component_address);

  return (
    <TableRow>
      <DataTableCell>
        <Link
          to={`/accounts/${substateIdToString(component_address)}`}
          style={{
            textDecoration: "none",
            color: "inherit",
          }}
        >
          {accountLabel}
        </Link>
      </DataTableCell>
      <DataTableCell>
        <CopyAddress address={substateIdToString(component_address)} />
      </DataTableCell>
      <DataTableCell>
        {account.account.owner_key_id && "Derived" in account.account.owner_key_id
          ? account.account.owner_key_id.Derived.index.toString()
          : "imported"}
      </DataTableCell>
      <DataTableCell>
        <CopyAddress address={address} />
      </DataTableCell>
      <DataTableCell>
        {is_default ? (
          <Chip icon={<StarIcon />} label="Default" color="primary" size="small" />
        ) : (
          <Button
            variant="outlined"
            size="small"
            startIcon={<StarBorderIcon />}
            disabled={isSettingDefault}
            onClick={() => onSetDefault(account)}
          >
            {isSettingDefault ? "Setting..." : "Set default"}
          </Button>
        )}
      </DataTableCell>
      <DataTableCell>
        <IconButton component={Link} to={`/accounts/${substateIdToString(component_address)}`}>
          <ChevronRight />
        </IconButton>
      </DataTableCell>
    </TableRow>
  );
}

function Accounts() {
  const [showAccountDialog, setShowAddAccountDialog] = useState(false);
  const [settingDefaultAccount, setSettingDefaultAccount] = useState<string | null>(null);
  const [accountFormState, setAccountFormState] = useState({
    accountName: "",
    signingKeyIndex: "",
    fee: "",
  });
  const {
    data: dataAccountsList,
    isLoading: isLoadingAccountsList,
    isError: isErrorAccountsList,
    error: errorAccountsList,
  } = useAccountsList(0, 10);

  const { mutateAsync: mutateAddAccount } = useAccountsCreate();
  const { mutateAsync: mutateSetDefaultAccount } = useAccountsSetDefault();
  const { showError, showSuccess } = useErrorNotification();

  const showAddAccountDialog = (setElseToggle: boolean = !showAccountDialog) => {
    setShowAddAccountDialog(setElseToggle);
    setAccountFormState({
      accountName: "",
      signingKeyIndex: "",
      fee: "",
    });
  };

  const onSubmitAddAccount = async () => {
    await mutateAddAccount(
      {
        accountName: accountFormState.accountName,
      },
      {
        onSettled: () => {
          setAccountFormState({
            accountName: "",
            signingKeyIndex: "",
            fee: "",
          });
          setShowAddAccountDialog(false);
          queryClient.invalidateQueries({ queryKey: ["accounts"] });
        },
      },
    );
  };

  const onSetDefaultAccount = async (accountInfo: AccountInfo) => {
    const { name, component_address } = accountInfo.account;
    const accountLabel = name || shortenSubstateId(component_address);

    setSettingDefaultAccount(component_address);
    try {
      await mutateSetDefaultAccount({
        account: { ComponentAddress: component_address },
      });
      showSuccess(`${accountLabel} is now the default account`);
    } catch (error) {
      showError(error instanceof Error ? error.message : "Failed to set default account");
    } finally {
      setSettingDefaultAccount(null);
    }
  };

  const onAccountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    setAccountFormState({
      ...accountFormState,
      [e.target.name]: e.target.value,
    });
  };

  return (
    <>
      <BoxHeading2
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "0.5rem",
        }}
      >
        {showAccountDialog && (
          <Fade in={showAccountDialog}>
            <Form onSubmit={onSubmitAddAccount} className="flex-container">
              <TextField
                name="accountName"
                label="Account Name"
                value={accountFormState.accountName}
                onChange={onAccountChange}
                style={{ flexGrow: 1 }}
              />
              <Button variant="contained" type="submit">
                Add Account
              </Button>
              <Button variant="outlined" onClick={() => showAddAccountDialog(false)}>
                Cancel
              </Button>
            </Form>
          </Fade>
        )}
        {!showAccountDialog && (
          <Fade in={!showAccountDialog}>
            <div className="flex-container">
              <Button variant="outlined" startIcon={<AddIcon />} onClick={() => showAddAccountDialog()}>
                Add Account
              </Button>
            </div>
          </Fade>
        )}
      </BoxHeading2>
      <FetchStatusCheck
        isLoading={isLoadingAccountsList}
        isError={isErrorAccountsList}
        errorMessage={errorAccountsList?.message || "Error fetching data"}
      >
        <Fade in={!isLoadingAccountsList && !isErrorAccountsList}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Name</TableCell>
                  <TableCell>Component</TableCell>
                  <TableCell>Key index</TableCell>
                  <TableCell>Address</TableCell>
                  <TableCell>Default</TableCell>
                  <TableCell>Details</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {dataAccountsList &&
                  dataAccountsList.accounts.map((account: AccountInfo, index) => (
                    <Account
                      account={account}
                      isSettingDefault={settingDefaultAccount === account.account.component_address}
                      onSetDefault={onSetDefaultAccount}
                      key={index}
                    />
                  ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Fade>
      </FetchStatusCheck>
    </>
  );
}

export default Accounts;
