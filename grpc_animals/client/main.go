package main

import (
	"context"
	"fmt"
	"log"
	"os"
	"strconv"
	"time"

	pb "grpc_animals/gen"

	"google.golang.org/grpc"
	"google.golang.org/grpc/credentials/insecure"
)

func clearScreen() {
	fmt.Print("\033[H\033[2J")
}

func printMenu() {
	fmt.Println("===================================")
	fmt.Println("      ANIMAL CRUD - CLIENTE")
	fmt.Println("===================================")
	fmt.Println("1. Crear nuevo animal")
	fmt.Println("2. Ver animal por ID")
	fmt.Println("3. Listar todos los animales")
	fmt.Println("4. Actualizar animal")
	fmt.Println("5. Eliminar animal")
	fmt.Println("0. Salir")
	fmt.Println("===================================")
	fmt.Print("Selecciona una opción: ")
}

func createAnimal(client pb.AnimalServiceClient) {
	fmt.Println("\n--- CREAR NUEVO ANIMAL ---")

	var name, species, breed string

	fmt.Print("Nombre: ")
	fmt.Scanln(&name)
	fmt.Print("Especie: ")
	fmt.Scanln(&species)
	fmt.Print("Raza: ")
	fmt.Scanln(&breed)

	ctx, cancel := context.WithTimeout(context.Background(), time.Second)
	defer cancel()

	resp, err := client.CreateAnimal(ctx, &pb.CreateAnimalRequest{
		Name:    name,
		Species: species,
		Breed:   breed,
	})

	if err != nil {
		log.Printf("Error al crear animal: %v", err)
		return
	}

	fmt.Printf("\nAnimal creado exitosamente con ID: %d\n", resp.Animal.Id)
	fmt.Printf("   Nombre: %s, Especie: %s, Raza: %s\n",
		resp.Animal.Name, resp.Animal.Species, resp.Animal.Breed)
}

func getAnimal(client pb.AnimalServiceClient) {
	fmt.Println("\n--- VER ANIMAL POR ID ---")

	var idStr string
	fmt.Print("ID del animal: ")
	fmt.Scanln(&idStr)

	id, err := strconv.Atoi(idStr)
	if err != nil {
		log.Printf("ID inválido: %v", err)
		return
	}

	ctx, cancel := context.WithTimeout(context.Background(), time.Second)
	defer cancel()

	resp, err := client.GetAnimal(ctx, &pb.GetAnimalRequest{Id: int32(id)})

	if err != nil {
		log.Printf("Error al obtener animal: %v", err)
		return
	}

	fmt.Printf("   ID: %d\n", resp.Animal.Id)
	fmt.Printf("   Nombre: %s\n", resp.Animal.Name)
	fmt.Printf("   Especie: %s\n", resp.Animal.Species)
	fmt.Printf("   Raza: %s\n", resp.Animal.Breed)
}

func listAnimals(client pb.AnimalServiceClient) {
	fmt.Println("\n--- LISTAR TODOS LOS ANIMALES ---")

	ctx, cancel := context.WithTimeout(context.Background(), time.Second)
	defer cancel()

	resp, err := client.ListAnimals(ctx, &pb.ListAnimalsRequest{})

	if err != nil {
		log.Printf("Error al listar animales: %v", err)
		return
	}

	fmt.Printf("Total de animales: %d\n\n", resp.TotalCount)

	if len(resp.Animals) == 0 {
		fmt.Println("No hay animales registrados.")
		return
	}

	fmt.Println("ID\tNOMBRE\t\tESPECIE\t\tRAZA")
	fmt.Println("----------------------------------------")
	for _, animal := range resp.Animals {
		fmt.Printf("%d\t%s\t\t%s\t\t%s\n",
			animal.Id,
			animal.Name,
			animal.Species,
			animal.Breed)
	}
}

func updateAnimal(client pb.AnimalServiceClient) {
	fmt.Println("\n--- ACTUALIZAR ANIMAL ---")

	var idStr, name, species, breed string

	fmt.Print("ID del animal a actualizar: ")
	fmt.Scanln(&idStr)

	id, err := strconv.Atoi(idStr)
	if err != nil {
		log.Printf("ID inválido: %v", err)
		return
	}

	fmt.Print("Nuevo nombre: ")
	fmt.Scanln(&name)
	fmt.Print("Nueva especie: ")
	fmt.Scanln(&species)
	fmt.Print("Nueva raza: ")
	fmt.Scanln(&breed)

	ctx, cancel := context.WithTimeout(context.Background(), time.Second)
	defer cancel()

	resp, err := client.UpdateAnimal(ctx, &pb.UpdateAnimalRequest{
		Id:      int32(id),
		Name:    name,
		Species: species,
		Breed:   breed,
	})

	if err != nil {
		log.Printf("Error al actualizar animal: %v", err)
		return
	}

	fmt.Printf("\nAnimal actualizado exitosamente:\n")
	fmt.Printf("   ID: %d, Nombre: %s, Especie: %s, Raza: %s\n",
		resp.Animal.Id, resp.Animal.Name, resp.Animal.Species, resp.Animal.Breed)
}

func deleteAnimal(client pb.AnimalServiceClient) {
	fmt.Println("\n--- ELIMINAR ANIMAL ---")

	var idStr string
	fmt.Print("ID del animal a eliminar: ")
	fmt.Scanln(&idStr)

	id, err := strconv.Atoi(idStr)
	if err != nil {
		log.Printf("ID inválido: %v", err)
		return
	}

	var confirm string
	fmt.Printf("¿Estás seguro de eliminar el animal con ID %d? (s/n): ", id)
	fmt.Scanln(&confirm)

	if confirm != "s" && confirm != "S" {
		fmt.Println("Operación cancelada.")
		return
	}

	ctx, cancel := context.WithTimeout(context.Background(), time.Second)
	defer cancel()

	resp, err := client.DeleteAnimal(ctx, &pb.DeleteAnimalRequest{Id: int32(id)})

	if err != nil {
		log.Printf("Error al eliminar animal: %v", err)
		return
	}

	if resp.Success {
		fmt.Printf("%s\n", resp.Message)
	} else {
		fmt.Printf("%s\n", resp.Message)
	}
}

func main() {
	conn, err := grpc.NewClient("localhost:50051", grpc.WithTransportCredentials(insecure.NewCredentials()))
	if err != nil {
		log.Fatalf("Error al conectar: %v", err)
	}
	defer conn.Close()

	client := pb.NewAnimalServiceClient(conn)

	for {
		clearScreen()
		printMenu()

		var opcion string
		fmt.Scanln(&opcion)

		switch opcion {
		case "1":
			createAnimal(client)
		case "2":
			getAnimal(client)
		case "3":
			listAnimals(client)
		case "4":
			updateAnimal(client)
		case "5":
			deleteAnimal(client)
		case "0":
			os.Exit(0)
		default:
			fmt.Println("Opción no válida")
		}

		fmt.Println("\nPresiona Enter para continuar...")
		fmt.Scanln()
	}
}
