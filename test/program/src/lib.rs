use borsh::{BorshDeserialize, BorshSerialize};
use solana_program::{
    account_info::{next_account_info, AccountInfo},
    entrypoint,
    entrypoint::ProgramResult,
    msg,
    program_error::ProgramError,
    pubkey::Pubkey,
};

/// Хранимое состояние аккаунта
#[derive(BorshSerialize, BorshDeserialize, Debug)]
pub struct GreetingAccount {
    pub counter: u32,
}

entrypoint!(process_instruction);

/// Основная функция программы
pub fn process_instruction(
    program_id: &Pubkey,
    accounts: &[AccountInfo],
    _instruction_data: &[u8],
) -> ProgramResult {
    msg!("Hello Solana Playground!");

    let accounts_iter = &mut accounts.iter();
    let account = next_account_info(accounts_iter)?;

    // Проверяем, что аккаунт принадлежит программе
    if account.owner != program_id {
        msg!("Account does not have the correct program id");
        return Err(ProgramError::IncorrectProgramId);
    }

    // Загружаем данные аккаунта
    let mut greeting_account = GreetingAccount::try_from_slice(&account.data.borrow())?;

    // Увеличиваем счётчик
    greeting_account.counter += 1;

    // Сохраняем обратно
    greeting_account.serialize(&mut *account.data.borrow_mut())?;

    msg!("Greeted {} time(s)!", greeting_account.counter);

    Ok(())
}
